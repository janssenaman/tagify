// View route
app.get('/view/:id', (req, res) => {
  const id = req.params.id;
  const meta = METADATA[id];
  if (!meta) return res.status(404).send('Not found');

  const entered = req.query.entered;

  // Password check
  if (meta.passwordProtected && entered !== meta.password) {
    // Serve a styled password page
    return res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Enter Password</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: #f4f6f9;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
          }
          .container {
            background: #fff;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
            width: 100%;
            max-width: 400px;
            text-align: center;
          }
          input[type="password"] {
            width: 100%;
            padding: 10px;
            margin: 10px 0;
            border-radius: 8px;
            border: 1px solid #ccc;
          }
          button {
            padding: 10px 20px;
            border: none;
            border-radius: 8px;
            background-color: #4CAF50;
            color: white;
            cursor: pointer;
            font-size: 16px;
          }
          button:hover {
            background-color: #45a049;
          }
          h2 { margin-bottom: 15px; color: #333; }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>Password Required</h2>
          <form method="GET">
            <input type="password" name="entered" placeholder="Enter password" required />
            <button type="submit">Submit</button>
          </form>
        </div>
      </body>
      </html>
    `);
  }

  // Display content page
  let html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Your Content</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          background: #f4f6f9;
          display: flex;
          justify-content: center;
          align-items: flex-start;
          min-height: 100vh;
          padding: 40px 0;
        }
        .container {
          background: #fff;
          padding: 30px;
          border-radius: 12px;
          box-shadow: 0 5px 15px rgba(0,0,0,0.1);
          width: 90%;
          max-width: 600px;
        }
        h3 { color: #333; }
        p { font-size: 16px; color: #555; }
        img, video, audio { display: block; margin: 20px auto; max-width: 100%; }
      </style>
    </head>
    <body>
      <div class="container">
  `;

  if (meta.textMessage) html += `<h3>Text Message:</h3><p>${meta.textMessage}</p>`;

  if (meta.filename) {
    const ext = path.extname(meta.filename).toLowerCase();
    const filePath = `/view-file/${id}`;
    if (['.jpg', '.jpeg', '.png', '.gif'].includes(ext)) {
      html += `<img src="${filePath}" alt="Uploaded Image"/>`;
    } else if (['.mp4', '.webm', '.ogg'].includes(ext)) {
      html += `<video controls><source src="${filePath}" type="video/mp4"></video>`;
    } else if (['.mp3', '.wav', '.ogg'].includes(ext)) {
      html += `<audio controls><source src="${filePath}" type="audio/mpeg"></audio>`;
    }
  }

  html += `
      </div>
    </body>
    </html>
  `;

  res.send(html);
});
