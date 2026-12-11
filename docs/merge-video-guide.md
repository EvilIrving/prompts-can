# 视频片段合并与压缩速查

将同一目录（如 `temp/`）下的多段 `.mp4` 视频无损拼接后统一压缩为 H.264 成品。

## 标准流程

1. 生成拼接列表 `filelist.txt`：

```bash
ls temp/*.mp4 | sed "s/^/file '/;s/$/'/" > filelist.txt
```

2. 按原编码直接拼接：

```bash
ffmpeg -f concat -safe 0 -i filelist.txt -c copy merged_video.mp4
```

3. 压缩输出视频：

```bash
ffmpeg -i merged_video.mp4 -vcodec libx264 -crf 23 -preset medium compressed_video.mp4
```

## 格式不一致时的预处理

若源片段的编码参数或分辨率不统一导致 `concat` 失败，先统一重编码为相同规格后再拼接：

```bash
ffmpeg -i input.mp4 -vf "scale=1280:720" -c:v libx264 -crf 23 -preset medium output.mp4
```
