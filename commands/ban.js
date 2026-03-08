const { PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'ban',
  description: 'Bannit un membre du serveur. Usage: !ban @membre [raison]',
  async execute(message, args) {
    if (!message.guild) return;
    if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
      return message.reply("Tu n'as pas la permission de bannir des membres.");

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
    if (!target.bannable) return message.reply('Je ne peux pas bannir ce membre.');

    await target.ban({ reason }).catch(err => {
      console.error(err);
      return message.reply('Échec du ban.');
    });
    message.channel.send(`${target.user.tag} a été banni. Raison: ${reason}`);
  }
};
