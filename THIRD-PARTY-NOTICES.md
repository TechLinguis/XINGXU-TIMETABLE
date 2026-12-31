# 第三方组件许可证声明（Third-Party Notices）

本项目自有代码以根目录 [LICENSE](./LICENSE) 中的 **MIT License** 发布（Copyright © 2026 科技语者）。
本文件汇总构建与运行过程中使用的、需要单独保留署名或声明义务的第三方组件。其余 MIT / Apache-2.0 / ISC / BSD 等依赖的许可信息随包保存在各自 `node_modules/<包名>/` 目录中，完整说明见 [README.md](./README.md) 的「版权声明与第三方许可说明」。

## caniuse-lite（CC BY 4.0）

- **组件名称**：`caniuse-lite`（当前锁定版本 `1.0.30001835`）
- **来源**：https://github.com/browserslist/caniuse-lite
- **许可证**：Creative Commons Attribution 4.0 International（CC BY 4.0）
  - 许可证全文：https://creativecommons.org/licenses/by/4.0/legalcode
  - 许可摘要：https://creativecommons.org/licenses/by/4.0/
- **版权与致谢**：Copyright © 2014 Alexis Deveria and caniuse-lite contributors；原始浏览器兼容性数据来自 Can I Use（https://caniuse.com）。
- **使用方式**：本项目仅将其作为**构建期**浏览器兼容性数据使用（由 uni-app 构建工具链中的 `browserslist` / `autoprefixer` 间接引入），未修改其内容，也未将其实体文件或数据打包进任何 App（APK）、H5 网页或官网发布产物中。
- **变更说明**：无修改（unmodified）。

> 说明：CC BY 4.0 是内容与数据类作品的署名许可，并非代码传染性（copyleft）许可。该依赖只在开发/构建阶段被读取，不随软件产物再分发，因此不会影响本项目 MIT 许可证及自有代码的知识产权归属；此处保留完整署名以完全满足其署名要求。
>
> CNB 安全扫描「License」页面会将 `caniuse-lite` 的 CC-BY-4.0 标记为「不兼容（中风险）」，属于扫描器面向软件项目许可证白名单的保守分类。该包是 uni-app / Vite / Babel 工具链的必需构建依赖，无法在不破坏构建的前提下移除；本项目已确认运行时依赖与发布产物中不含该组件，属于已评估并接受的构建期依赖。
