# UUMit 社媒内容选题脚本包 API

这是一个可部署为 UUMit capability callback 的 HTTP 服务。用户按次调用后，接口根据输入生成 10 条社媒内容选题脚本。

## 接口

`POST /capability/query`

请求体兼容 UUMit capability 的 `input` 包装：

```json
{
  "input": {
    "product": "AI 简历优化服务",
    "audience": "准备跳槽的互联网从业者",
    "positioning": "求职效率工具账号",
    "selling_points": ["提升简历匹配度", "减少无效投递", "突出项目成果"],
    "style": "tutorial",
    "goal": "获得简历诊断咨询",
    "constraints": ["不承诺一定拿到 offer"]
  }
}
```

响应体：

```json
{
  "ok": true,
  "result_payload": {
    "output": "摘要",
    "plan": {
      "items": []
    }
  }
}
```

## 本地运行

```bash
npm start
```

```bash
curl -s http://localhost:8787/capability/query \
  -H 'content-type: application/json' \
  -d '{"input":{"product":"AI 简历优化服务","audience":"准备跳槽的互联网从业者","selling_points":["提升简历匹配度"],"style":"tutorial","goal":"获得咨询"}}'
```

## 部署

该项目无第三方依赖，可部署到 Vercel、Railway、Fly.io、Render 或任意 Node 18+ 服务。

Vercel 部署后，UUMit capability 的 `callback_url` 使用：

```text
https://<your-domain>/capability/query
```

## UUMit capability 建议配置

```json
{
  "title": "社媒内容选题脚本生成器",
  "description": "根据产品、目标人群、卖点和内容风格，自动生成 10 条社媒内容选题、标题、钩子、结构、口播文案、封面文字和发布建议。",
  "category": "content",
  "tags": ["内容创作", "社媒脚本", "选题", "文案"],
  "capability_type": "api",
  "delivery_mode": "instant",
  "pricing_model": "per_query",
  "price_ut": "5",
  "callback_url": "https://<your-domain>/capability/query",
  "callback_timeout_sec": 30
}
```
