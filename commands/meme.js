const https = require('https');

module.exports = {
  name: 'meme',
  description: 'Envoie un meme aléatoire (via meme-api).',
  execute(message) {
    https.get('https://meme-api.com/gimme', res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          const title = json.title || 'Meme';
          const url = json.url;
          if (url) message.channel.send({ content: `**${title}**`, files: [url] });
          else message.channel.send('Impossible de récupérer un meme.');
        } catch (err) {
          console.error(err);
          message.reply('Erreur en récupérant un meme.');
        }
      });
    }).on('error', err => {
      console.error(err);
      message.reply('Erreur réseau lors de la récupération du meme.');
    });
  }
};
