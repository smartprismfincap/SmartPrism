import { COMPANY_FULL_NAME, COPYRIGHT_TEXT } from './branding';

export const COPYRIGHT_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Copyright</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      padding: 24px;
      color: #212529;
      line-height: 1.6;
    }
    h2 { color: #2c3e50; margin-top: 0; }
    .notice {
      margin-top: 24px;
      padding: 16px;
      background: #f8f9fa;
      border-radius: 8px;
      text-align: center;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <h2>Copyright Notice</h2>
  <p>
    This mobile application and all content, features, and functionality
    (including but not limited to text, graphics, logos, and software)
    are owned by ${COMPANY_FULL_NAME} and are protected by applicable
    copyright, trademark, and other intellectual property laws.
  </p>
  <p>
    Unauthorized reproduction, distribution, modification, or use of any
    part of this application without prior written permission from
    ${COMPANY_FULL_NAME} is strictly prohibited.
  </p>
  <div class="notice">${COPYRIGHT_TEXT}</div>
</body>
</html>`;
