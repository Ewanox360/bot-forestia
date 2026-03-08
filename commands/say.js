module.exports = {
  name: 'say',
  description: 'Fait parler le bot. Usage: !say ton message',
  async execute(message, args) {
    if (!args.length) return message.reply('Donne un message à dire.');
    const text = args.join(' ');
    try {
      await message.delete().catch(() => {});
      message.channel.send(text);
    } catch (err) {
      console.error(err);
      message.reply(text);
    }
  }
};
