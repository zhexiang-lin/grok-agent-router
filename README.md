# grok-agent-router

Zero-dependency Node.js ES module that dynamically routes tasks across xAI `grok-4.7` reasoning effort tiers (`low`, `medium`, `high`, `xhigh`) based on task complexity and latency budgets while preserving shared system prefixes for prompt caching.

## Usage
```bash
export XAI_API_KEY="your_api_key"
node router.mjs "Refactor async worker pool to prevent race condition on shutdown."
```

## License
MIT
