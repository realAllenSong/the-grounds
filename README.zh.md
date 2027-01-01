<h1 align="center">The Grounds</h1>

<p align="center">
  把弗吉尼亚大学的校园，按真实比例搬进一个网页。<br/>
  可以转着看，可以走，可以进楼，可以换时间。<br/>
  打开就能逛，不用注册，也不用装东西。
</p>

<p align="center">
  <b>4,199 栋建筑，27,829 棵树，位置都来自公开测量数据。</b><br/>
  <a href="#数据从哪里来">数据从哪里来</a>
</p>

<p align="center">
  <a href="https://grounds.entropinia.com/"><b>打开网页</b></a> · <a href="README.md">English</a> · <a href="#安装">安装</a> · <a href="CONTRIBUTING.md">改一栋楼</a> · <a href="docs/WANTED.md">缺照片的楼</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue.svg" alt="许可证：AGPL-3.0" /></a>
  <img src="https://img.shields.io/badge/runs_in-WebGL_2-orange" alt="支持 WebGL 2 的浏览器都能打开" />
  <a href="https://github.com/realAllenSong/the-grounds/actions/workflows/ci.yml"><img src="https://github.com/realAllenSong/the-grounds/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
</p>

<p align="center">
  <img src="docs/images/hero.jpg" width="800" alt="黄昏时从南边看圆厅和大草坪" />
  <br/><sub>这里的每张图都是网页本身的画面。</sub>
</p>

---

这是校友的个人作品，和弗吉尼亚大学没有隶属关系，也没有得到学校背书，页面里没有用学校的标志。

| | |
|---|---|
| ![Shannon Library](docs/images/shannon.jpg) | ![Rice Hall](docs/images/rice.jpg) |
| ![Old Cabell Hall 的礼堂](docs/images/cabell.jpg) | ![Clark Hall 的壁画厅](docs/images/clark.jpg) |

## 能做什么

- **从高处看。** 拖动转视角，滚轮或双指拉近，也可以直接搜楼名。叫小名也行：`o-hill`、`afc`、`mem gym`、`clem`、`食堂`。
- **走一走。** W A S D 或方向键走，按住 Shift 跑，拖动看四周，点地面也能走过去。
- **进楼。** 点一栋楼，再点“走进去”。可以换楼层，也可以切到剖面模型和平面图。
- **换时间**，从早到晚。
- 中文和英文都有。

## 安装

需要 [Node.js](https://nodejs.org) 22。

```bash
git clone https://github.com/realAllenSong/the-grounds.git
cd the-grounds/web
npm install
npm run dev
```

打开 http://localhost:7373。`npm run build` 会在 `web/dist` 生成静态网站，放到任何网页空间都能用。

## 改一栋楼

大部分楼在 [`campus/looks.json`](campus/looks.json) 里只占一行，写着墙、屋顶、窗和门。改掉这一行，跑一个脚本，刷新网页就能看到。步骤在 [CONTRIBUTING.md](CONTRIBUTING.md)。

如果你正好在学校，[docs/WANTED.md](docs/WANTED.md) 列了还没看清楚的楼，路过时看一眼就能帮上忙。

## 数据从哪里来

| 内容 | 来源 |
|---|---|
| 楼的轮廓、道路、名字 | OpenStreetMap |
| 地形、高度、屋顶形状、树 | 美国地质调查局 2015 年的激光雷达 |
| 圆厅 | 按弗大图书馆的三维扫描量出来 |
| 十座 Pavilion | 美国历史建筑测绘图 |
| 飞行员雕像 | 弗大图书馆的三维扫描 |
| 墙、窗、门 | 对着照片记下来的，都在 `campus/looks.json` |

## 不足

- 照片没拍到的那几面是推测，镇上其他房子也是推测。
- 室内大约四十个厅照着照片或建筑师的平面图做。另有 21 间阶梯教室和普通教室，房间号、楼层和座位数是真的，形状和装修是推测的。其余楼层平面和家具都是编的。
- 路上的行人、车，还有路边的标牌、消火栓、长椅都是编的。人脸是图像生成工具做的，不是任何真人。声音是公有领域的实地录音，不是在弗大录的。
- 2015 年以后盖的楼，高度按层数估算。
- 除了飞行员，其他雕像只做了大致的样子。
- 奴工纪念碑按公布的尺寸建，上面的名字和 Isabella Gibbons 的双眼没有仿制，值得到现场去看。
- 手机上画得轻一些：草更少，影子更柔，窗户细节走近了才出现。

## 目录

| 目录 | 内容 |
|---|---|
| `web/src` | 网页本身：地面、建筑、树、光、行走、室内 |
| `web/public` | 网页加载的数据和模型 |
| `campus` | 每栋楼的记录，以及把测量数据变成网页数据的脚本 |
| `rotunda` | 圆厅和大草坪的 Blender 脚本 |

只有重做地形或轮廓时才需要原始测量文件，把 `UVA_DATA` 指向存放它们的目录就行。

## 常见问题

**这是学校官方做的吗？** 不是，见上面的说明。

**能用在课程或学生项目里吗？** 可以，按[许可证](#许可证)使用，保留署名。

**和 Google Earth 有什么不同？** 能进楼，能用人的高度走，看到不对的地方还能自己改。

**有地方错了，或者少了东西。** 开一个 issue，写上楼名和它应有的样子，也可以直接提交修改。

## 许可证

代码采用 [GNU AGPL v3](LICENSE)，可以使用、修改和分享。如果发布改过的版本，或者拿它开网站，需要同时公开源码，并保留 [NOTICE](NOTICE) 里的署名。需要其他授权方式，请写信到 song@entropinia.com。

地图数据来自 OpenStreetMap，继续遵守 [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)，具体是哪些文件见 [NOTICE](NOTICE)。

## 致谢

© [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)、美国地质调查局、弗吉尼亚大学图书馆、美国国会图书馆的历史建筑测绘（HABS）、[three.js](https://threejs.org)。
