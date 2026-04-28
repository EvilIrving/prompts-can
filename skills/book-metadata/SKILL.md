---
name: book-metadata
description: 整理txt电子书，重命名并添加元数据
allowed-tools: Glob Read Edit Bash WebSearch
---

## Workflow

### Step 1: Find All Book Files
```
Glob: pattern="**/*.txt"
Exclude: paths containing DataURI, processed_books, _DataURI
```
List all found files, then process **one by one**.

### Step 2: Read Existing Metadata
```
Read: file_path="/path/to/file.txt", limit=5
```
For **each file**, read first 5 lines to detect existing frontmatter (title:, author:, year:).

### Step 3: Search for Accurate Metadata
```
WebSearch: query="《书名》 原作 初版年份"
```
For **this file**, search for first publication year — NOT download year or reprint year.

**Critical rule**: For collections (全集/作品集), use the earliest work's year.

Common year corrections:
| 书名 | 错误年份 | 正确年份 |
|------|----------|----------|
| 简·奥斯汀小说全集 | 2025 | 1811 |
| 鲁迅全集 | 2015 | 1938 |
| 萧红全集 | 2014 | 1935 |
| 张爱玲大全集 | 2018 | 1943 |
| 卡尔维诺作品集 | 2019 | 1947 |
| 海明威文集 | 2019 | 1925 |

### Step 4: Fix Incorrect Metadata
For **this file**, fix:
- Year is download/edition year → replace with first publication year
- Wrong language → set to `zh`
- Missing `genre` → add genre
- Verbose title → strip to pure title

### Step 5: Write Metadata Header
```
Edit: file_path="/path/to/file.txt", old_string="旧内容", new_string="新内容"
```
Write metadata at top of **this file**:
```
title: 书名
author: 作者
year: YYYY
language: zh
genre: 类型
---

```

Title cleaning rules:
- Remove marketing text: `(收录倾城之恋...全景展现)` → remove
- Remove publisher tags: `·XX出版社` → remove
- Remove download source suffixes: `_爱阅文学网.txt` → remove
- Use `·` (middle dot) for name/title separators, not `+`

### Step 6: Rename This File
```
Bash: mv "old_filename.txt" "new_filename.txt"
```
Target: `{title}-{author}-{year}.txt` (e.g. `流俗地-黎紫书-2020.txt`)
Example: `流俗地-黎紫书-2020.txt`

### Step 7: Repeat for Next File
After completing Steps 2-6 for one file, move to the next file.
Repeat until all files are processed.

### Summary Table
Present a table showing:
| 修正前文件 | 修正后文件 | 年份修正 | 语言修正 |
|------------|------------|----------|----------|
| old.txt | new.txt | 2015→1938 | en→zh |

## Metadata Standards

### Language Codes
- Chinese: `zh`
- English: `en`
- Japanese: `ja`
- French: `fr`
- German: `de`

### Genre Types
| Genre | Use for |
|-------|---------|
| 小说 | Novels, fiction |
| 散文 | Essays, prose |
| 诗歌 | Poetry |
| 全集 | Complete works collections |
| 书信集 | Letters collection |
| 非虚构 | Non-fiction |
| 随笔 | Essays |

### Year Rule
**Always use original work's first publication year**, not download/edition/reprint year.
