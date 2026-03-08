module.exports = {
  name: 'userinfo',
  description: "Affiche des informations sur un membre. Usage: !userinfo [@membre]",
  execute(message, args) {
    const member = message.mentions.members.first() || message.member;
    const roles = member.roles.cache.filter(r => r.name !== '@everyone').map(r => r.name).join(', ') || 'Aucun';
    const embed = {
      color: 0x00AE86,
      title: `Infos: ${member.user.tag}`,
      fields: [
        { name: 'ID', value: member.id, inline: true },
        { name: 'Compte créé', value: member.user.createdAt.toUTCString(), inline: true },
        { name: 'A rejoint', value: (member.joinedAt ? member.joinedAt.toUTCString() : 'N/A'), inline: true },
        { name: 'Rôles', value: roles }
      ],
      thumbnail: { url: member.user.displayAvatarURL({ dynamic: true }) }
    };
    message.channel.send({ embeds: [embed] });
  }
};
