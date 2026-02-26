require('dotenv').config();

const { Client, GatewayIntentBits } = require('discord.js');
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  getVoiceConnection
} = require('@discordjs/voice');

const ytdl = require('@distube/ytdl-core');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const queue = new Map();

client.once('clientReady', () => {
  console.log(`🔥 Shibi ULTRA PRO listo como ${client.user.tag}`);
});

// 👋 Bienvenida
client.on('guildMemberAdd', member => {
  const canal = member.guild.systemChannel;
  if (!canal) return;
  canal.send(`👋 Que onda shibis! Bienvenido ${member} 🐶🔥`);
});

client.on('messageCreate', async message => {

  if (message.author.bot) return;

  const args = message.content.trim().split(/ +/);
  const command = args[0].toLowerCase();

  // !hola
  if (command === '!hola' || command === '!shihola' || command === '!Shihola') {
    return message.reply('🐶 ¡Hola! Soy Shibi ULTRA PRO');
  }

  // !play
  if (command === '!play' || command === '!shiplay' || command === '!Shiplay') {

    const url = args[1];

    if (!url)
      return message.reply('Pon un link de YouTube 🐶');

    if (!ytdl.validateURL(url))
      return message.reply('Link inválido 😢');

    if (!message.member.voice.channel)
      return message.reply('Debes estar en un canal de voz 🎧');

    let serverQueue = queue.get(message.guild.id);

    const info = await ytdl.getInfo(url);

    const song = {
      title: info.videoDetails.title,
      url: url
    };

    if (!serverQueue) {

      const player = createAudioPlayer();

      serverQueue = {
        songs: [],
        player,
        connection: null
      };

      queue.set(message.guild.id, serverQueue);

      const connection = joinVoiceChannel({
        channelId: message.member.voice.channel.id,
        guildId: message.guild.id,
        adapterCreator: message.guild.voiceAdapterCreator
      });

      serverQueue.connection = connection;
      connection.subscribe(player);

      player.on(AudioPlayerStatus.Idle, () => {
        serverQueue.songs.shift();
        playSong(message.guild, message.channel);
      });

      player.on('error', error => {
        console.log('Error del player:', error);
        serverQueue.songs.shift();
        playSong(message.guild, message.channel);
      });
    }

    serverQueue.songs.push(song);

    message.reply(`🎵 Añadido a la cola: **${song.title}**`);

    if (serverQueue.songs.length === 1) {
      playSong(message.guild, message.channel);
    }
  }

  // !skip
  if (command === '!skip' || command === '!shiskip' || command === '!Shiskip') {
    const serverQueue = queue.get(message.guild.id);
    if (!serverQueue)
      return message.reply('No hay música 😢');

    serverQueue.player.stop();
    message.reply('⏭ Canción saltada!');
  }

  // !stop
  if (command === '!stop' || command === '!shistop' || command === '!Shistop') {
    const connection = getVoiceConnection(message.guild.id);
    if (connection) connection.destroy();

    queue.delete(message.guild.id);
    message.reply('⏹ Música detenida shibis!');
  }

  // !queue
  if (command === '!queue' || command === '!shiqueue' || command === '!Shiqueue') {
    const serverQueue = queue.get(message.guild.id);

    if (!serverQueue || serverQueue.songs.length === 0)
      return message.reply('No hay canciones en cola 😢');

    const lista = serverQueue.songs
      .map((song, index) => `${index + 1}. ${song.title}`)
      .join('\n');

    message.reply(`📜 Cola:\n${lista}`);
  }

});

async function playSong(guild, channel) {

  const serverQueue = queue.get(guild.id);

  if (!serverQueue || serverQueue.songs.length === 0) {
    serverQueue?.connection?.destroy();
    queue.delete(guild.id);
    return;
  }

  const song = serverQueue.songs[0];

  try {

    const stream = ytdl(song.url, {
      filter: 'audioonly',
      quality: 'highestaudio',
      highWaterMark: 1 << 25
    });

    const resource = createAudioResource(stream);

    serverQueue.player.play(resource);

    channel.send(`🎶 Reproduciendo ahora: **${song.title}** 🐶🔥`);

  } catch (error) {
    console.log('Error al reproducir:', error);
    serverQueue.songs.shift();
    playSong(guild, channel);
  }
}

client.login(process.env.TOKEN);