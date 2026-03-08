require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ChannelType
} = require('discord.js');

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

const RULES_CHANNEL_ID = process.env.RULES_CHANNEL_ID || '1473670037733904557';
const WELCOME_CATEGORY_ID = process.env.WELCOME_CATEGORY_ID || '1479801010292523009';
const WELCOME_CHANNEL_NAME = process.env.WELCOME_CHANNEL_NAME || 'bienvenue';
const NEW_MEMBER_ROLE_NAME = process.env.NEW_MEMBER_ROLE_NAME || 'Nouveau Membre';
const MEMBER_ROLE_NAME = process.env.MEMBER_ROLE_NAME || 'Membre';
const ACCEPT_RULES_BUTTON_ID = 'accept_rules_button';
const TICKET_CATEGORY_ID = process.env.TICKET_CATEGORY_ID || '';
const TICKET_PANEL_CHANNEL_ID = process.env.TICKET_PANEL_CHANNEL_ID || '';
const TICKET_STAFF_ROLE_NAME = process.env.TICKET_STAFF_ROLE_NAME || 'Staff';
const OPEN_TICKET_BUTTON_ID = 'open_ticket_button';
const CLOSE_TICKET_BUTTON_ID = 'close_ticket_button';
const ticketCreationLocks = new Set();

if (!token) {
  console.error('DISCORD_TOKEN manquant dans .env.');
  process.exit(1);
}

if (!clientId) {
  console.error('CLIENT_ID manquant dans .env.');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

const rulesEmbed = new EmbedBuilder()
  .setColor(0x2f3136)
  .setTitle('📜 RÈGLEMENT DU DISCORD')
  .setDescription([
    'En rejoignant ce serveur, vous acceptez automatiquement de respecter ce règlement.',
    '',
    'Tout manquement peut entraîner des sanctions: avertissement, mute, kick, ban temporaire ou définitif.',
    'En cas de problème, contacte le Staff via le salon ticket.',
    '',
    '• **Respect et courtoisie**',
    'Respect obligatoire envers tous les membres.',
    'Provocations, harcèlement et comportements toxiques interdits.',
    '',
    '• **Langage approprié**',
    'Insultes, propos discriminatoires, racistes, sexistes, homophobes interdits.',
    'Contenus pornographiques ou choquants interdits.',
    '',
    '• **Interdiction du spam**',
    'Flood, messages répétés, abus d emojis et majuscules excessives interdits.',
    '',
    '• **Contenu inapproprié**',
    'Ce serveur est communautaire: contenu pornographique, violent ou choquant interdit.',
    '',
    '• **Publicité interdite**',
    'Aucune pub (serveurs Discord, réseaux, YouTube, etc.) sans autorisation du Staff.',
    '',
    '• **Pseudo et photo de profil**',
    'Aucun pseudo ou avatar offensant, provocateur ou inapproprié.',
    '',
    '• **Raid strictement interdit**',
    'Toute tentative de raid entraîne un ban définitif immédiat.',
    '',
    '• **Respect des salons**',
    'Poste tes messages dans les bons salons pour garder le serveur organisé.',
    '',
    '⚖️ **IMPORTANT**',
    'Les règles s appliquent à tous, sans exception.',
    'Le Staff se réserve le droit d adapter les sanctions selon la situation.'
  ].join('\n'));

const acceptRulesRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId(ACCEPT_RULES_BUTTON_ID)
    .setLabel("J'accepte le règlement")
    .setStyle(ButtonStyle.Success)
);

const openTicketRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId(OPEN_TICKET_BUTTON_ID)
    .setLabel('📩 Creer un ticket support')
    .setStyle(ButtonStyle.Secondary)
);

const closeTicketRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId(CLOSE_TICKET_BUTTON_ID)
    .setLabel('Fermer le ticket')
    .setStyle(ButtonStyle.Danger)
);

const slashCommands = [
  new SlashCommandBuilder().setName('ping').setDescription('Teste la latence du bot'),
  new SlashCommandBuilder().setName('help').setDescription('Liste les commandes disponibles'),
  new SlashCommandBuilder()
    .setName('ticketpanel')
    .setDescription('Envoie le panneau de creation de tickets'),
  new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Affiche des informations sur un membre')
    .addUserOption(option => option.setName('membre').setDescription('Membre cible').setRequired(false)),
  new SlashCommandBuilder()
    .setName('say')
    .setDescription('Fait parler le bot')
    .addStringOption(option => option.setName('texte').setDescription('Message a envoyer').setRequired(true)),
  new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Expulse un membre')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(option => option.setName('membre').setDescription('Membre a expulser').setRequired(true))
    .addStringOption(option => option.setName('raison').setDescription('Raison').setRequired(false)),
  new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bannit un membre')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(option => option.setName('membre').setDescription('Membre a bannir').setRequired(true))
    .addStringOption(option => option.setName('raison').setDescription('Raison').setRequired(false)),
  new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Debannit un membre via son ID')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addStringOption(option => option.setName('id').setDescription('ID utilisateur a debannir').setRequired(true))
    .addStringOption(option => option.setName('raison').setDescription('Raison').setRequired(false)),
  new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Met en timeout un membre')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(option => option.setName('membre').setDescription('Membre a timeout').setRequired(true))
    .addIntegerOption(option => option.setName('minutes').setDescription('Duree en minutes').setRequired(true))
    .addStringOption(option => option.setName('raison').setDescription('Raison').setRequired(false))
].map(command => command.toJSON());

async function ensureRole(guild, roleName) {
  let role = guild.roles.cache.find(r => r.name === roleName);
  if (role) return role;
  role = await guild.roles.create({
    name: roleName,
    mentionable: false,
    reason: 'Role cree automatiquement par le bot'
  });
  return role;
}

async function ensureWelcomeChannel(guild) {
  const category = await guild.channels.fetch(WELCOME_CATEGORY_ID).catch(() => null);
  if (!category || category.type !== ChannelType.GuildCategory) {
    console.warn(`Categorie bienvenue introuvable dans ${guild.name}: ${WELCOME_CATEGORY_ID}`);
    return null;
  }

  let welcomeChannel = guild.channels.cache.find(
    channel => channel.type === ChannelType.GuildText
      && channel.parentId === WELCOME_CATEGORY_ID
      && channel.name.toLowerCase() === WELCOME_CHANNEL_NAME.toLowerCase()
  );

  if (welcomeChannel) return welcomeChannel;

  welcomeChannel = await guild.channels.create({
    name: WELCOME_CHANNEL_NAME,
    type: ChannelType.GuildText,
    parent: WELCOME_CATEGORY_ID,
    topic: 'Messages de bienvenue automatiques'
  });

  return welcomeChannel;
}

async function configureRulesAccess(guild, newMemberRole, welcomeChannelId) {
  const rulesChannel = await guild.channels.fetch(RULES_CHANNEL_ID).catch(() => null);
  if (!rulesChannel) {
    console.warn(`Salon reglement introuvable dans ${guild.name}: ${RULES_CHANNEL_ID}`);
    return null;
  }

  for (const channel of guild.channels.cache.values()) {
    if (!channel.permissionOverwrites || channel.type === ChannelType.GuildForum) continue;

    try {
      if (channel.id === RULES_CHANNEL_ID || channel.id === welcomeChannelId) {
        await channel.permissionOverwrites.edit(newMemberRole, {
          ViewChannel: true,
          SendMessages: false,
          AddReactions: false
        });
      } else {
        await channel.permissionOverwrites.edit(newMemberRole, {
          ViewChannel: false
        });
      }
    } catch (err) {
      console.warn(`Impossible de modifier les permissions du salon ${channel.name}:`, err.message);
    }
  }

  return rulesChannel;
}

async function ensureRulesMessage(guild) {
  const rulesChannel = await guild.channels.fetch(RULES_CHANNEL_ID).catch(() => null);
  if (!rulesChannel || !rulesChannel.isTextBased()) return;

  const existingMessages = await rulesChannel.messages.fetch({ limit: 100 }).catch(() => null);
  const existing = existingMessages
    ? existingMessages.find(
      msg => msg.author.id === client.user.id
        && msg.components.some(row => row.components.some(component => component.customId === ACCEPT_RULES_BUTTON_ID))
    )
    : null;

  const payload = {
    content: 'Bienvenue. Lis le reglement puis clique sur le bouton pour acceder au serveur.',
    embeds: [rulesEmbed],
    components: [acceptRulesRow]
  };

  if (existing) {
    await existing.edit(payload).catch(() => null);
    return;
  }

  await rulesChannel.send(payload);
}

async function hasRecentWelcomeMessage(channel, memberId) {
  if (!channel || !channel.isTextBased()) return false;

  const recentMessages = await channel.messages.fetch({ limit: 30 }).catch(() => null);
  if (!recentMessages) return false;

  const now = Date.now();
  return recentMessages.some(msg => {
    if (!msg.author || msg.author.id !== client.user.id) return false;
    const ageMs = now - msg.createdTimestamp;
    if (ageMs > 2 * 60 * 1000) return false;
    return msg.mentions?.users?.has(memberId);
  });
}

function toSafeTicketName(value) {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 18) || 'membre';
}

function getTicketOwnerIdFromChannel(channel) {
  const topic = channel?.topic || '';
  const match = topic.match(/ticket-owner:(\d+)/);
  return match ? match[1] : null;
}

async function findOpenTicketForUser(guild, userId) {
  await guild.channels.fetch().catch(() => null);
  return guild.channels.cache.find(channel => {
    if (channel.type !== ChannelType.GuildText) return false;
    return getTicketOwnerIdFromChannel(channel) === userId;
  }) || null;
}

async function ensureTicketCategory(guild) {
  if (TICKET_CATEGORY_ID) {
    const category = await guild.channels.fetch(TICKET_CATEGORY_ID).catch(() => null);
    if (category && category.type === ChannelType.GuildCategory) return category;
  }
  return null;
}

async function sendTicketPanel(channel) {
  const panelEmbed = new EmbedBuilder()
    .setColor(0x2b2d31)
    .setTitle('Support')
    .setDescription([
      'Pour creer un ticket, clique sur le bouton ci-dessous 📩',
      '',
      'Un membre du staff te repondra des que possible.'
    ].join('\n'))
    .setFooter({ text: 'Systeme de tickets du serveur' });

  await channel.send({
    embeds: [panelEmbed],
    components: [openTicketRow]
  });
}

async function createTicketChannel(guild, user) {
  if (ticketCreationLocks.has(user.id)) {
    return null;
  }

  ticketCreationLocks.add(user.id);
  try {
    const existing = await findOpenTicketForUser(guild, user.id);
    if (existing) {
      return { channel: existing, created: false };
    }

  const staffRole = guild.roles.cache.find(role => role.name === TICKET_STAFF_ROLE_NAME) || null;
  const category = await ensureTicketCategory(guild);
  const safeName = toSafeTicketName(user.username);

  const channel = await guild.channels.create({
    name: `ticket-${safeName}`,
    type: ChannelType.GuildText,
    parent: category?.id,
    topic: `ticket-owner:${user.id}`,
    permissionOverwrites: [
      {
        id: guild.roles.everyone.id,
        deny: ['ViewChannel']
      },
      {
        id: user.id,
        allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'AttachFiles']
      },
      {
        id: client.user.id,
        allow: ['ViewChannel', 'SendMessages', 'ManageChannels', 'ReadMessageHistory']
      },
      ...(staffRole
        ? [{
          id: staffRole.id,
          allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory']
        }]
        : [])
    ]
  });

  await channel.send({
    content: `${user}`,
    embeds: [new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle('Ticket ouvert')
      .setDescription([
        'Ton ticket est bien cree.',
        '',
        'Decris ton probleme ici avec le plus de details possible.',
        'Le staff te repondra rapidement.'
      ].join('\n'))],
    components: [closeTicketRow]
  });

    return { channel, created: true };
  } finally {
    ticketCreationLocks.delete(user.id);
  }
}

async function setupOnboardingForGuild(guild) {
  const newMemberRole = await ensureRole(guild, NEW_MEMBER_ROLE_NAME);
  await ensureRole(guild, MEMBER_ROLE_NAME);
  const welcomeChannel = await ensureWelcomeChannel(guild);
  await configureRulesAccess(guild, newMemberRole, welcomeChannel?.id);
  await ensureRulesMessage(guild);
}

client.once('clientReady', async () => {
  console.log(`Connecte en tant que ${client.user.tag}`);
  for (const guild of client.guilds.cache.values()) {
    try {
      await setupOnboardingForGuild(guild);
      if (TICKET_PANEL_CHANNEL_ID) {
        const panelChannel = await guild.channels.fetch(TICKET_PANEL_CHANNEL_ID).catch(() => null);
        if (panelChannel && panelChannel.isTextBased()) {
          const messages = await panelChannel.messages.fetch({ limit: 50 }).catch(() => null);
          const hasPanel = messages
            ? messages.some(msg => msg.author.id === client.user.id
              && msg.components.some(row => row.components.some(component => component.customId === OPEN_TICKET_BUTTON_ID)))
            : false;
          if (!hasPanel) await sendTicketPanel(panelChannel);
        }
      }
    } catch (err) {
      console.error(`Erreur setup onboarding pour ${guild.name}:`, err);
    }
  }
});

client.on('guildMemberAdd', async member => {
  try {
    const newMemberRole = await ensureRole(member.guild, NEW_MEMBER_ROLE_NAME);
    await member.roles.add(newMemberRole, 'Nouveau membre: role onboarding auto');

    const welcomeChannel = await ensureWelcomeChannel(member.guild);
    if (welcomeChannel && welcomeChannel.isTextBased()) {
      const alreadySent = await hasRecentWelcomeMessage(welcomeChannel, member.id);
      if (alreadySent) return;

      await welcomeChannel.send({
        content: [
          `✨ ${member}, bienvenue sur le serveur.`,
          'Nous sommes ravis de te voir ici.',
          `Avant de commencer, passe par <#${RULES_CHANNEL_ID}> et clique sur **J'accepte le règlement** pour debloquer l acces complet.`
        ].join('\n')
      });
    }
  } catch (err) {
    console.error('Erreur lors de l onboarding d un nouveau membre:', err);
  }
});

client.on('interactionCreate', async interaction => {
  try {
    if (interaction.isButton() && interaction.customId === OPEN_TICKET_BUTTON_ID) {
      if (!interaction.guild) {
        await interaction.reply({ content: 'Cette action est disponible uniquement sur le serveur.', ephemeral: true });
        return;
      }

      const ticketResult = await createTicketChannel(interaction.guild, interaction.user);
      if (!ticketResult) {
        await interaction.reply({ content: 'Creation en cours... attends 1-2 secondes puis reessaie.', ephemeral: true });
        return;
      }

      if (!ticketResult.created) {
        await interaction.reply({
          content: `Ton ticket est deja pret: ${ticketResult.channel}`,
          ephemeral: true
        });
        return;
      }

      await interaction.reply({ content: `Ton ticket est pret: ${ticketResult.channel}`, ephemeral: true });
      return;
    }

    if (interaction.isButton() && interaction.customId === CLOSE_TICKET_BUTTON_ID) {
      if (!interaction.guild || !interaction.channel) {
        await interaction.reply({ content: 'Action impossible ici.', ephemeral: true });
        return;
      }

      const ownerId = getTicketOwnerIdFromChannel(interaction.channel);
      const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
      if (!member) {
        await interaction.reply({ content: 'Membre introuvable.', ephemeral: true });
        return;
      }
      const staffRole = interaction.guild.roles.cache.find(role => role.name === TICKET_STAFF_ROLE_NAME);
      const isStaff = staffRole ? member.roles.cache.has(staffRole.id) : false;
      const isOwner = ownerId === interaction.user.id;
      const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);

      if (!isOwner && !isStaff && !isAdmin) {
        await interaction.reply({ content: 'Seul le createur du ticket ou le staff peut fermer ce ticket.', ephemeral: true });
        return;
      }

      await interaction.reply({ content: 'Fermeture du ticket dans 3 secondes...' });
      setTimeout(async () => {
        await interaction.channel.delete('Ticket ferme').catch(() => null);
      }, 3000);
      return;
    }

    if (interaction.isButton() && interaction.customId === ACCEPT_RULES_BUTTON_ID) {
      const member = interaction.member;
      if (!member || !interaction.guild) {
        await interaction.reply({ content: 'Action impossible ici.', ephemeral: true });
        return;
      }

      const newMemberRole = await ensureRole(interaction.guild, NEW_MEMBER_ROLE_NAME);
      const memberRole = await ensureRole(interaction.guild, MEMBER_ROLE_NAME);

      if (member.roles.cache.has(memberRole.id)) {
        await interaction.reply({ content: 'Tu as deja acces au serveur.', ephemeral: true });
        return;
      }

      if (member.roles.cache.has(newMemberRole.id)) {
        await member.roles.remove(newMemberRole, 'Reglement accepte');
      }
      await member.roles.add(memberRole, 'Reglement accepte');

      await interaction.reply({ content: 'Merci. Tu as maintenant acces au serveur.', ephemeral: true });
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'ping') {
      await interaction.reply(`Pong ! ${client.ws.ping}ms`);
      return;
    }

    if (interaction.commandName === 'help') {
      await interaction.reply({
        content: 'Commandes: /ping, /help, /ticketpanel, /userinfo, /say, /kick, /ban, /unban, /mute',
        ephemeral: true
      });
      return;
    }

    if (interaction.commandName === 'ticketpanel') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
        await interaction.reply({ content: 'Tu dois avoir la permission de gerer les salons pour utiliser cette commande.', ephemeral: true });
        return;
      }
      await sendTicketPanel(interaction.channel);
      await interaction.reply({ content: 'Panneau ticket envoye.', ephemeral: true });
      return;
    }

    if (interaction.commandName === 'userinfo') {
      const user = interaction.options.getUser('membre') || interaction.user;
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      const roles = member
        ? member.roles.cache.filter(role => role.name !== '@everyone').map(role => role.name).join(', ') || 'Aucun'
        : 'Inconnu';

      await interaction.reply({
        embeds: [{
          color: 0x00ae86,
          title: `Infos: ${user.tag}`,
          fields: [
            { name: 'ID', value: user.id, inline: true },
            { name: 'Compte cree', value: user.createdAt.toUTCString(), inline: true },
            { name: 'Roles', value: roles }
          ],
          thumbnail: { url: user.displayAvatarURL({ size: 256 }) }
        }]
      });
      return;
    }

    if (interaction.commandName === 'say') {
      const text = interaction.options.getString('texte', true);
      await interaction.reply({ content: 'Message envoye.', ephemeral: true });
      await interaction.channel.send(text);
      return;
    }

    if (interaction.commandName === 'kick') {
      const user = interaction.options.getUser('membre', true);
      const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) {
        await interaction.reply({ content: 'Membre introuvable.', ephemeral: true });
        return;
      }
      if (!member.kickable) {
        await interaction.reply({ content: 'Je ne peux pas expulser ce membre.', ephemeral: true });
        return;
      }
      await member.kick(reason);
      await interaction.reply(`${user.tag} a ete expulse. Raison: ${reason}`);
      return;
    }

    if (interaction.commandName === 'ban') {
      const user = interaction.options.getUser('membre', true);
      const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) {
        await interaction.reply({ content: 'Membre introuvable.', ephemeral: true });
        return;
      }
      if (!member.bannable) {
        await interaction.reply({ content: 'Je ne peux pas bannir ce membre.', ephemeral: true });
        return;
      }
      await member.ban({ reason });
      await interaction.reply(`${user.tag} a ete banni. Raison: ${reason}`);
      return;
    }

    if (interaction.commandName === 'unban') {
      const userId = interaction.options.getString('id', true).trim();
      const reason = interaction.options.getString('raison') || 'Aucune raison fournie';

      if (!/^\d{17,20}$/.test(userId)) {
        await interaction.reply({ content: 'ID invalide. Envoie un ID Discord numerique.', ephemeral: true });
        return;
      }

      const banInfo = await interaction.guild.bans.fetch(userId).catch(() => null);
      if (!banInfo) {
        await interaction.reply({ content: 'Cet utilisateur n est pas banni (ou introuvable).', ephemeral: true });
        return;
      }

      await interaction.guild.members.unban(userId, reason);
      await interaction.reply(`${banInfo.user.tag} a ete debanni. Raison: ${reason}`);
      return;
    }

    if (interaction.commandName === 'mute') {
      const user = interaction.options.getUser('membre', true);
      const minutes = interaction.options.getInteger('minutes', true);
      const reason = interaction.options.getString('raison') || 'Aucune raison fournie';
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) {
        await interaction.reply({ content: 'Membre introuvable.', ephemeral: true });
        return;
      }
      await member.timeout(minutes * 60 * 1000, reason);
      await interaction.reply(`${user.tag} a ete mute pendant ${minutes} minute(s). Raison: ${reason}`);
    }
  } catch (err) {
    console.error(err);
    const payload = { content: 'Une erreur est survenue lors de la commande.', ephemeral: true };
    if (interaction.replied || interaction.deferred) await interaction.followUp(payload);
    else await interaction.reply(payload);
  }
});

async function deployCommands() {
  const rest = new REST({ version: '10' }).setToken(token);
  if (guildId) {
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: slashCommands });
    await rest.put(Routes.applicationCommands(clientId), { body: [] });
    console.log('Slash commands deployees sur le serveur (guild) et commandes globales nettoyees.');
  } else {
    await rest.put(Routes.applicationCommands(clientId), { body: slashCommands });
    console.log('Slash commands globales deployees (propagation lente possible).');
    console.log('Ajoute GUILD_ID dans .env pour un deploiement instantane et eviter les doublons visibles.');
  }
}

deployCommands()
  .then(() => client.login(token))
  .catch(err => {
    if (String(err?.message || '').includes('Used disallowed intents')) {
      console.error('Discord refuse un intent privilegie. Active "SERVER MEMBERS INTENT" dans Developer Portal > Bot > Privileged Gateway Intents.');
    }
    console.error('Erreur lors du deploiement des commandes slash:', err);
    process.exit(1);
  });
