const { PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'kick',
  description: 'Expulse un membre du serveur. Usage: !kick @membre [raison]',
  async execute(message, args) {
    if (!message.guild) return;
    if (!message.member.permissions.has(PermissionsBitField.Flags.KickMembers))
      return message.reply("Tu n'as pas la permission d'expulser des membres.");

    let target = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
    if (!target && args[0]) {
      try {
        target = await message.guild.members.fetch(args[0]);
      } catch {
        target = null;
      }
    }
    if (!target) return message.reply('Membre introuvable.');
    const reason = args.slice(1).join(' ') || 'Aucune raison fournie';
    if (!target.kickable) return message.reply('Je ne peux pas expulser ce membre.');

    await target.kick(reason).catch(err => {
      console.error(err);
      return message.reply('Échec de l\'expulsion.');
    });
    message.channel.send(`${target.user.tag} a été expulsé. Raison: ${reason}`);
  }
};
