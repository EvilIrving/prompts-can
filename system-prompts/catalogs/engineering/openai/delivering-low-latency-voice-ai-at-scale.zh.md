# OpenAI 如何大规模交付低延迟语音 AI

**原文：** https://openai.com/index/delivering-low-latency-voice-ai-at-scale/  
**公司：** OpenAI  
**类型：** Engineering  
---

作者：Yi Zhang 与 William McDonald，Members of Technical Staff  
发布于 2026 年 5 月 4 日

语音 AI 只有在对话以说话的速度推进时才感觉自然。当网络挡道时，人们立刻会听出来：尴尬停顿、被截断的打断，或延迟的 barge-in（插话打断）。这对 ChatGPT 语音、用 Realtime API 构建的开发者、在交互工作流中的智能体，以及需要在用户仍在说话时处理音频的模型，都很重要。

在 OpenAI 的规模下，这转化为三项具体要求：

1. **全球覆盖**，服务超过 9 亿周活跃用户  
2. **快速连接建立**，使用户在会话一开始就能开始说话  
3. **低且稳定的媒体往返时间**，抖动与丢包低，使轮次切换感觉干脆  

负责实时 AI 交互的 OpenAI 团队近期重构了我们的 WebRTC 栈，以应对规模上开始碰撞的三个约束：每会话一端口的媒体终结不太适合 OpenAI 基础设施；有状态的 ICE（Interactive Connectivity Establishment）与 DTLS（Datagram Transport Layer Security）会话需要稳定归属；全局路由必须保持第一跳延迟低。本文介绍我们构建的 **split relay + transceiver**（分离中继 + 收发器）架构：对客户端保留标准 WebRTC 行为，同时改变数据包在 OpenAI 基础设施内部的路由方式。

## WebRTC 让我们做出实时 AI 产品

WebRTC 是在浏览器、移动应用与服务器之间发送低延迟音频、视频与数据的开放标准。它常与点对点通话联系在一起，但也是客户端到服务器实时系统的实用基础，因为它把交互媒体中的难点标准化了：ICE 用于连接建立与 NAT（Network Address Translation）穿越；DTLS 与 SRTP（Secure Real-time Transport Protocol）用于加密传输；编解码器协商用于音频压缩与解码；RTCP（Real-time Transport Control Protocol）用于质量控制；以及客户端侧的回声消除与抖动缓冲等特性。

这种标准化对 AI 产品很重要。没有 WebRTC，每个客户端都需要不同答案：如何跨 NAT 建立连接、如何加密媒体、如何协商编解码器（用于传输与解压的编解码器），以及如何适应变化的网络条件。有了 WebRTC，我们可以建立在浏览器与移动平台已实现的协议栈上，把精力集中在把实时媒体连接到模型的基础设施上。

我们也建立在 WebRTC 生态本身之上，包括成熟的开源实现，以及保持浏览器、移动应用与服务器互操作的标准工作。Justin Uberti（WebRTC 原始架构师之一）与 Sean DuBois（Pion 的创建者与维护者）的奠基工作，使像我们这样的团队能建立在久经考验的媒体基础设施上，而不是重造底层传输、加密与拥塞控制行为。幸运的是，Justin 与 Sean 如今都是 OpenAI 同事，帮助指导我们如何把 WebRTC 与实时 AI 拉得更近。

对 AI 而言，最重要的属性是音频作为**连续流**到达。口语智能体可以在用户仍在说话时开始转写、推理、调用工具或生成语音，而不是等完整上传。这就是系统感觉像对话，而不是像对讲机（push-to-talk）的差别。

## 选择媒体架构

选定 WebRTC 后，下一个问题是在哪里终结它（我们在何处接受并拥有 WebRTC 连接——例如在边缘），以及如何把这些会话连接到推理后端。终结位置很重要，因为它决定我们如何处理实时会话状态、媒体传输、路由、延迟与故障隔离。

**SFU**（selective forwarding unit，选择性转发单元）是一种媒体服务器：从每个参与者接收一路 WebRTC 流，并有选择地转发流给其他参与者。在该模型中，SFU 为每个参与者终结单独的 WebRTC 连接，AI 作为会话中的另一参与者加入。这对本质上多方的产品——群组通话、课堂或协作会议——可以是好匹配。它把音频编解码器、RTCP 消息、数据通道、录制与每流策略放在一处。[^1]

即便在客户端到 AI 的产品中，SFU 也常是默认起点，因为团队可复用一套已验证系统做信令、媒体路由、录制、可观测性，以及未来扩展如人工交接或增加更多参与者。

我们的负载不同。多数会话是 1:1——一个用户对一个模型，或一个应用对一个实时智能体——每一轮都对延迟敏感。对这种流量形态，我们选择了 **transceiver（收发器）模型**：WebRTC 边缘服务终结客户端连接，再把媒体与事件转换为更简单的内部协议，供模型推理、转写、语音生成、工具使用与编排使用。

在该设计中，transceiver 是唯一拥有 WebRTC 会话状态的服务，包括 ICE 连接检查、DTLS 握手、SRTP 加密密钥与会话生命周期。这里的「终结」意味着 transceiver 是完成这些握手并加解密媒体的端点。把状态放在一处使会话归属更易推理，也让后端服务能像普通服务一样扩展，而不必自己充当 WebRTC 对等端。

## 核心部署问题：WebRTC 遇上 Kubernetes

选定 transceiver 模型后，我们的首次实现是基于 Pion 的单一 Go 服务，同时处理信令与媒体终结。它支撑 ChatGPT 语音、Realtime API 的 WebRTC 端点，以及若干研究项目。

运维上，transceiver 服务做两件事：

- **信令：** SDP 协商、编解码器选择、ICE 凭据与会话建立  
- **媒体：** 终结下游 WebRTC 连接，并维护到后端服务的上游连接以做推理与编排  

我们希望该服务像基础设施其余部分一样运行：在 Kubernetes 上，负载可随需求扩缩，并在主机间移动。但传统的每会话一端口 WebRTC 模型与该环境契合很差，因为它依赖巨大的公共 UDP 端口范围——这些端口难以暴露、加固，并在 pod 增删或重新调度时保持。[^2]

### 端口耗尽

第一个问题是每会话一端口模型本身。在高并发下，这意味着暴露并管理非常大的 UDP 端口范围。

云负载均衡器与 Kubernetes 服务并不是围绕每个服务数万公共 UDP 端口设计的。每增加一个范围，都会在负载均衡配置、健康检查、防火墙策略与发布安全上增加运维复杂度。[^3]

大 UDP 端口范围难以加固，因为它们扩大了外部可达表面，并使网络策略更难审计。

它们对自动扩缩也契合差。Kubernetes 中 pod 不断增删与重新调度。要求每个 pod 预留并宣告大而稳定的端口范围，会使弹性变得脆弱。[^4]

这就是为何许多 WebRTC 系统转向每服务器单一 UDP 端口，并在该端口后做应用层解复用。[^5]

### 状态粘滞

每服务器单端口设计解决了端口数量，却引入第二个问题：在集群中保持每个会话的归属。

ICE 与 DTLS 是有状态协议。创建会话的进程需要持续接收该会话的数据包，才能验证连接检查、完成 DTLS 握手、解密 SRTP，并处理后续会话变更如 ICE 重启。若同一会话的包落到不同进程，建立可能失败或媒体可能中断。

这给了我们具体目标：向公网暴露小而固定的 UDP 表面，同时仍把每个包路由到拥有对应 WebRTC 会话的 transceiver。

### WebRTC 媒体架构比较

我们评估了多种到达该目标的方式，包括 TURN（Traversal Using Relays around NAT），边缘中继终结客户端分配并代其转发流量。[^2]

| 方法 | 优点 | 缺点 |
|------|------|------|
| 每会话唯一 IP:port（也称原生直连 UDP） | 直接客户端到服务器媒体路径；数据路径无转发层 | 每会话需一个公共 UDP 端口；大端口范围难暴露与加固；不适合 Kubernetes 与云负载均衡器 |
| 每服务器唯一 IP:port | 比每会话暴露小得多的公共 UDP 足迹；一个共享套接字可解复用多会话 | 在单主机上干净，但单独不能跨共享负载均衡集群；单主机上的会话解复用只在包到达该主机后才有帮助；跨负载均衡集群时，首包仍可能落到错误实例，因此仍需确定性方式把每个会话导向拥有它的进程 |
| TURN 中继（协议终结） | 客户端只需到达 TURN 中继地址与端口；可在边缘集中策略 | TURN 分配增加建立往返；跨 TURN 服务器移动或恢复分配仍困难 |
| 无状态转发器 + 有状态终结器（OpenAI 的 relay + transceiver） | 小公共 UDP 足迹；transceiver 仍拥有完整 WebRTC 会话 | 媒体到达拥有会话的 transceiver 前多一跳转发；需要 relay 与 transceiver 之间的自定义协调 |

## 架构概览：relay + transceiver

我们上线的架构把**数据包路由**与**协议终结**拆开。信令仍到达 transceiver 做会话建立，而媒体先经 relay 进入。Relay 是轻量 UDP 转发层，公共足迹小；transceiver 是其后的有状态 WebRTC 端点。

Relay **不**解密媒体、不运行 ICE 状态机、不参与编解码器协商。它读取足够的包元数据以选择目的地，再把包转发给拥有会话的 transceiver。Transceiver 仍看到正常 WebRTC 流，并仍拥有全部协议状态。从客户端视角，WebRTC 会话没有任何变化。

### 基于 ICE 凭据的路由

首包路由是该设置中的关键步骤。Relay 必须在包路径本身上路由来自客户端的首包，而不是停在外部查找服务上等待，且此时包路径上还没有任何会话。

每个 WebRTC 会话已携带协议原生的路由钩子：ICE username fragment，即 **ufrag**——在会话建立期间交换、并在 STUN 连接检查中回显的短标识符。我们生成服务端 ufrag，使其包含刚好足够的路由元数据，让 relay 推断目标集群与拥有会话的 transceiver。

信令期间，transceiver 分配会话状态，并在 SDP answer 中返回共享的 relay VIP 与 UDP 端口。VIP 是前置整个 relay 集群的虚拟 IP；与端口结合，它给客户端一个单一稳定目的地，例如 `203.0.113.10:3478`，尽管其后有许多 relay 实例。客户端媒体路径上的首包通常是 STUN（Session Traversal Utilities for NAT）绑定请求，ICE 用它验证包能否到达宣告地址。

Relay 只解析该首个 STUN 包中足够多的部分，读取服务端 ufrag、解码路由提示，并把包转发给拥有会话的 transceiver。每个 transceiver 监听共享 UDP 套接字——即绑定到内部 IP:port 的一个操作系统端点，而非每会话一个套接字。Relay 从客户端源 IP:port 到该 transceiver 目的地创建会话后，后续 DTLS、RTP 与 RTCP 包在会话内流动，无需再解码 ufrag。

Relay 的会话刻意极简，仅由内存中用于指导包转发的会话、以及用于监控的计数器与用于会话过期清理的定时器组成。这一设计选择把包路由直接保持在包路径上。若 relay 重启并丢失会话，下一个 STUN 包会从 ufrag 路由提示重建会话。为更可靠，我们用 Redis 缓存持有一旦建立的 `<client IP + Port, transceiver IP + Port>` 映射，以便在下一个 STUN 包到达之前更早恢复。

### Global Relay 与地理引导的信令

一旦把公共 UDP 表面缩到少数稳定地址与端口，我们就能在全球部署同一 relay 模式。**Global Relay** 是我们地理分布的 relay 入口集群，全部实现相同的包转发行为。

广泛的地理入口缩短客户端到 OpenAI 的第一跳，因为包可在地理与网络拓扑上都靠近用户的 relay 进入我们网络，而不是先经公网穿越到远方区域。实践中，这意味着更低延迟、更少抖动，以及流量到达我们骨干前更少可避免的丢包突发。[^6]

我们用 Cloudflare 的地理与邻近引导做信令，使初始 HTTP 或 WebSocket 请求到达附近的 transceiver 集群。请求上下文决定会话位置，以及向客户端宣告哪个 Global Relay 入口。SDP answer 提供 Global Relay 地址，而 ufrag 包含足够信息，让 Global Relay 把媒体路由到指定集群，再由 relay 路由到目标 transceiver。

地理引导的信令与 Global Relay 一起，把建立与媒体都放在附近入口路径上，同时把会话锚定在一个 transceiver。这降低信令与首次 ICE 连接检查的往返时间，直接缩短用户等待语音可开始的时间。

## Relay 实现与性能

我们用 Go 编写 relay 服务，并有意保持实现狭窄。在 Linux 上，内核网络栈从机器网卡接收 UDP 包并投递到套接字——进程在绑定 IP:Port 后读取的操作系统端点。Relay 运行在用户态，因此普通 Go 进程从该套接字读包头、更新少量流状态，并在不终结 WebRTC 的情况下转发包。我们不需要任何内核旁路框架——后者可让用户态进程直接轮询网络队列以获得更高包速率，但也会增加运维复杂度。

关键设计选择：

- **无协议终结：** Relay 只解析 STUN 头/ufrag；对后续 DTLS、RTP 与 RTCP 使用缓存状态，保持包不透明。  
- **短暂状态：** 维护小型、短超时、内存中的客户端地址到 transceiver 目的地映射，用于流状态与可观测性。  
- **水平扩展：** 多个 relay 实例在负载均衡器后并行运行。状态不是硬 WebRTC 状态，因此重启造成的流量丢失最小，流恢复很快。  

效率措施：

- **`SO_REUSEPORT`** 是 Linux 套接字选项，允许多个 relay worker 在同一机器上绑定同一 UDP 端口。内核随后把入站包分发给这些 worker，避免单一读循环瓶颈。  
- **`runtime.LockOSThread`** 把每个读 UDP 的 goroutine 钉到特定 OS 线程。与 `SO_REUSEPORT` 结合，往往使同一流（源与目的 IP:Port 加协议）的包落在同一 CPU 核心，改善缓存局部性并减少上下文切换。  
- **预分配缓冲与最小拷贝** 保持解析与分配开销低，避免 Go 中的垃圾回收压力。  

该实现对我们全球实时媒体流量、以相对较小的 relay 足迹即可处理，因此我们保留更简单的设计，而不是走上内核旁路路线。

## 结果与收获

该架构让我们能在 Kubernetes 中运行 WebRTC 媒体，而无需暴露数千 UDP 端口。这很重要，因为更小且固定的 UDP 表面更易加固与负载均衡，且基础设施可扩展而无需预留大公共端口范围。在 Kubernetes 更好的基础设施支持与更小表面带来的更高安全性下，该设计也保留客户端的标准 WebRTC 行为，并确认对无 SFU 的设计是我们负载的正确默认。我们多数会话是点对点、延迟敏感的，当推理服务不必像 WebRTC 对等端那样行为时，更容易扩展。

更广的教训是：增加复杂度的最佳位置是在薄路由层，而不是在每个后端服务，也不是在自定义客户端行为中。把路由元数据编码进协议原生字段，给了我们确定性的首包路由、小公共 UDP 足迹，以及把入口放在全球用户附近的足够灵活性。

几个选择尤为重要：

1. **在边缘保留协议语义。** 客户端仍说标准 WebRTC，保持浏览器与移动互操作完整。  
2. **把硬会话状态放在一处。** Transceiver 拥有 ICE、DTLS、SRTP 与会话生命周期；relay 只转发包。  
3. **用建立时已存在的信息做路由。** ICE ufrag 给了我们首包路由钩子，而无需热路径上的查找依赖。  
4. **先为常见情况优化，再考虑内核旁路。** 狭窄的 Go 实现，配合审慎使用 `SO_REUSEPORT`、线程钉扎与低分配解析，对我们的负载已足够。  

实时语音 AI 只有在基础设施让延迟感觉「看不见」时才真正可用。对我们而言，这意味着改变 WebRTC 部署的形态，而不改变客户端对 WebRTC 本身的期望。

## 参考文献

1. How Discord Handles Two and Half Million Concurrent Voice Users using WebRTC  
2. GitHub - l7mp/stunner: A Kubernetes media gateway for WebRTC  
3. WebRTC Ports in a nutshell [Examples] - BlogGeek.me  
4. Deploy to Kubernetes - LiveKit docs  
5. Use only a single UDP port instead a big port range for media connection - mediasoup  
6. Cloudflare Calls: millions of cascading trees all the way down  
