// Function to generate the error HTML string
function generateErrorHtml (port) {
  return `
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>OpsTerm 本地服务连接失败</title>
      <style>
        body {
          font-family: "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif;
          margin: 40px;
          line-height: 1.6;
          background: #07111f;
          color: #d8e2ef;
        }
        h1 {
          color: #ff7d96;
        }
        .section {
          margin-bottom: 20px;
        }
        ul {
          margin: 10px 0;
          padding-left: 20px;
        }
        code {
          color: #80ffea;
        }
      </style>
    </head>
    <body>
      <div class="section">
        <h1>OpsTerm 本地服务连接失败</h1>
        <p>无法连接到本地服务 <code>http://127.0.0.1:${port}</code>。这通常是代理软件、VPN、网络工具、防火墙或安全软件拦截了本机回环地址。</p>
        <p><strong>建议的解决方法：</strong></p>
        <ul>
          <li>检查代理软件，确保排除 <code>127.0.0.1</code> 和 OpsTerm 可执行文件。</li>
          <li>确认 VPN 或其他网络工具未重定向本地流量。</li>
          <li>检查防火墙或安全软件是否阻止本地端口。</li>
          <li>调整后重启 OpsTerm。</li>
        </ul>
      </div>
    </body>
    </html>
  `
}

module.exports = generateErrorHtml
