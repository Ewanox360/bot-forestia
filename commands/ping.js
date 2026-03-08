module.exports = {
  name: 'ping',
  description: 'Répond avec pong et la latence.',
  async execute(message) {
    const sent = await message.channel.send('Pong...');
    sent.edit(`Pong ! Latence: ${sent.createdTimestamp - message.createdTimestamp}ms`);
  }
};
