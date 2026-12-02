# 坏KiKi的小鱼缸

一个可以互动的治愈系水族馆：缸里共有 200 种外形、花纹和游法各异的鱼、海洋动物和宝可梦，包括海龟、玳瑁、海蛇、鳄龟等海底爬行动物，以及 100 只使用官方图鉴原版插画的水生与亲水宝可梦。点一下水里任意位置撒鱼食，谁吃到谁长大——每吃满 10 颗体长增加 5%，最多可到出生大小的 3 倍。海底还有海绵宝宝、派大星、章鱼哥、蟹老板，以及原版菠萝屋和蟹堡王；过一会儿会有潜水艇或潜水员路过。

养到最大的鱼会产出钻石，可以用来召唤和升级哥斯拉、升级汉堡鱼食、购买辣子鸡封印坏KiKi，或开启大宝藏。界面包含鱼类统计、操作反馈和可折叠商店，手机上也能方便使用。系统开启“减少动态效果”时，鱼和水草会游得慢一些。

页面用 [Vite](https://vite.dev) + TypeScript 编写，画面通过 Canvas 2D 呈现。水体、波光、微粒、沙床和原有鱼类为本地程序化绘制；100 只宝可梦使用按全国图鉴编号对应的[官方图鉴原版插画](https://assets.pokemon.com/assets/cms2/img/pokedex/full/129.png)，图片原样保存在 `public/pokemon/`，仅做等比例缩放与游动方向翻转。海绵宝宝角色与建筑采用原版素材，菠萝屋和蟹堡王仅去除动画场景背景；樱桃小丸子采用[官网角色页](https://www.chibimaru.tv/about/chara/)完整立绘，仅去除白底。角色素材保存在 `public/characters/`。所有素材随站点一起部署，没有运行时外部图片请求或其他运行时依赖。

## 本地运行

需要 Node.js 20.19+ 或 22.12+。

```bash
npm install
npm run dev
```

然后打开终端里打印的地址（默认是 http://127.0.0.1:47823）。

## 构建与 GitHub Pages

```bash
npm run build     # 类型检查、构建 dist/，并同步 Pages 根目录产物
npm run preview   # 在本地预览生产构建
```

`dist/` 是纯静态文件。`npm run build` 还会把结果同步到仓库根目录（`index.html`、`assets/`、`CNAME`），兼容从 `main` 根路径发布的 Pages 配置；`.github/workflows/deploy-pages.yml` 也会在推送到 `main` 后自动构建并部署。线上自定义域名为 [dirtykiki.com](https://dirtykiki.com)。

本地开发入口是 `index.vite.html`。根目录的 `index.html`、`assets/`、`pokemon/`、`characters/` 和 `favicon.svg` 是构建产物，请修改源文件后重新构建，不要直接编辑这些产物。

## 目录结构

- `index.vite.html`：页面结构、SVG 图标和文案
- `src/main.ts`：按钮、商店折叠、操作反馈、键盘喂食和动画循环
- `src/aquarium.ts`：鱼、鱼食、气泡、水体光影、沙床和路过访客的模拟
- `src/species.ts`：100 种鱼与海洋动物的外形、花纹和游动方式，以及总物种表
- `src/pokemon-species.ts`：100 只宝可梦的全国图鉴编号、本地官方插画加载和游动参数
- `public/pokemon/`：100 张未修改的官方图鉴 PNG 插画，构建时同步到 Pages 根目录
- `src/official-art.ts`：海底角色、建筑和小丸子的本地原图预加载与等比例绘制
- `public/characters/`：原版角色与建筑素材，构建时同步到 Pages 根目录
- `src/visitors.ts`：潜水艇和潜水员
- `src/town.ts`：海底原版角色与建筑的位置和行为
- `src/monster.ts` / `src/godzilla.ts`：坏KiKi与哥斯拉的行为和绘制
- `src/style.css`：玻璃质感界面、响应式布局和宝藏动画
- `public/favicon.svg`：网站图标
- `scripts/publish-pages.mjs`：将静态构建结果同步到 Pages 根目录
