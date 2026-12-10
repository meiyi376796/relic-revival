# 视觉与文案规范

公开站的设计语言是「青石拓印」：整站像一册拓片册页，宣纸为底、松烟墨为主，朱砂只出现在印章、地图点位和朱批式标记上。

## 设计令牌

| 项 | 约定 |
| --- | --- |
| 色彩 | 宣纸 `paper #EEEBE0` / 新宣 `surface #F7F4EA` / 松烟墨 `ink #24221B` / 青石 `stone #636C68` / 拓灰 `rub #A9A495` / 朱砂 `cinnabar #9E3B2C` |
| 字体 | 衬线（标题）/ 无衬线（正文）/ 楷体 `font-kai`（按语、引文）/ 等宽（编目数据） |
| 控件 | 三档高度 30 / 38 / 46px，按钮与输入框同档同高；统一使用 `btn(-primary/-outline/-cinnabar/-paper)`、`input(-lg)`、`select` 工具类 |
| 结构装置 | 题签 `ti-slip`、碑额双线 `rule-double-b`、反白拓片 `slab`、朱批 `zhu-mark`、钤印动效 `animate-stamp` |
| 版式 | 版心 `max-w-screen-2xl`，边距 `px-4 → sm:px-6 → lg:px-10`；圆角为 0；全页带 5% 纸纹颗粒 |
| 动效 | 仅作装饰，内容不依赖动画；所有动画兼容 `prefers-reduced-motion` |

管理后台是独立的暗色系统「墨库朱批」，样式收在 `.admin-root` 作用域内，令牌以 `--adm-*` 命名，与上表并存。

## 文案与标点

中文行文（UI 文案和代码注释）使用全角标点（参照 GB/T 15834）；代码、URL、数字编号等英文语境保持半角。
