module.exports = {
  name: 'help',
  description: 'Liste les commandes disponibles.',
  execute(message, args, client) {
    const commands = client.commands.map(c => `**${c.name}**: ${c.description || '—'}`).join('\n');
    message.channel.send({ content: `Commandes disponibles:\n${commands}` });
  }
};
