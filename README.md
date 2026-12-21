# 吕峻宇的研究与技术笔记

[访问博客](https://lv-jy.github.io/) · [项目作品集](https://lv-jy.github.io/projects/) · [研究方向](https://lv-jy.github.io/about/#research) · [文章归档](https://lv-jy.github.io/archive/) · [RSS](https://lv-jy.github.io/feed.xml)

我本科毕业于温州大学，现就读于国科大杭州高等研究院人工智能专业。这里记录我在多模态图像融合、机器人感知和软件开发中的实践。博客由 Jekyll 构建，使用原生 CSS 和 JavaScript，页面无需第三方脚本或字体。

## 本地预览

安装 Ruby 和 Bundler 后，在仓库根目录执行以下命令。

```sh
bundle install
bundle exec jekyll serve
```

访问 <http://localhost:4000/>。修改 `_config.yml` 后需要重启预览服务。

## 更新个人主页

- 在 `_data/projects.yml` 维护项目简介、技术栈、实践记录和下一步计划。项目的 `id` 决定详情页锚点，首页与作品集共用这份数据。配图在 `_includes/diagram.html` 中按 ID 选择。
- 在文章的 YAML 头部添加 `project: quadruped` 等项目 ID，文章会出现在对应项目下。
- 教育经历和论文由 `_data/profile.yml` 管理。列表为空时不展示栏目。每条教育经历填写 `school`、`program` 和可选的 `period`，每篇论文填写 `title`、`authors`、`venue`、`year`，可加 `url` 指向论文原文。仅填写已确认且适合公开的信息。

## 发布文章

```sh
bundle exec rake post title="模型部署笔记" slug=model-deployment
```

在生成的 Markdown 中填写 `subtitle`、`tags` 和正文。作者默认取自 `_config.yml`。文章有两个及以上二级标题时，阅读页会自动生成目录。已发布文章的日期和文件名决定链接，修改前请保留原有永久地址。

- `index.html` 和 `about.html` 包含首页和个人介绍，项目入口在 `_includes/project.html`。
- `archive.html` 支持 `?q=关键词&tag=标签`，正文索引由 `search.json` 在构建时生成。
- `assets/` 存放页面样式、交互脚本和矢量插图。离线缓存仅在生产构建中注册，新增核心资源时同步更新 `sw.js`。

## 构建与检查

```sh
JEKYLL_ENV=production bundle exec jekyll build
python3 tests/check_site.py
```

检查脚本使用 Python 3 标准库，验证站内链接、资源、搜索索引、RSS 和站点地图。推送到 `master` 后，GitHub Actions 自动构建并部署到 GitHub Pages。

## 来源与许可

本仓库最初 fork 自 [Hux Blog](https://github.com/Huxpro/huxpro.github.io)，已重写页面模板、样式和前端脚本。原项目由 Huxpro 按 Apache License 2.0 发布，包含来自 Clean Blog 的 MIT 许可组件。版权与许可声明见 [LICENSE](LICENSE)。
