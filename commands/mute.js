const { PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'mute',
  description: 'Met en timeout un membre. Usage: !mute @membre <minutes> [raison]',
  async execute(message, args) {
    if (!message.guild) return;
    if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
      return message.reply("Tu n'as pas la permission de modérer des membres.");

    let target = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
    if (!target && args[0]) {
      try {
        target = await message.guild.members.fetch(args[0]);
      } catch {
        target = null;
      }
    }
    if (!target) return message.reply('Membre introuvable.');

    const minutes = parseInt(args[1]) || 10;
    const reason = args.slice(2).join(' ') || 'Aucune raison fournie';
    const duration = minutes * 60 * 1000;

    await target.timeout(duration, reason).catch(err => {
      console.error(err);
      return message.reply('Impossible de mettre ce membre en timeout.');
    });
    message.channel.send(`${target.user.tag} a été mute pendant ${minutes} minute(s). Raison: ${reason}`);
  }
};
