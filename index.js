const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const express = require('express');

// === SETUP WEB SERVER UNTUK RENDER & UPTIMEROBOT ===
const app = express();
app.get('/', (req, res) => {
    res.send('Bot RISSSAURUS STORE is running!');
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Web server berjalan di port ${PORT}`);
});
// ===================================================

// Masukkan token dan Client ID bot kamu di sini
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

// Inisialisasi Client
const client = new Client({ 
    intents: [GatewayIntentBits.Guilds] 
});

// Konfigurasi Slash Command
const commands = [
    new SlashCommandBuilder()
        .setName('pemberitahuan')
        .setDescription('Kirim pesan pengumuman ke beberapa channel sekaligus')
        .addStringOption(option =>
            option.setName('teks')
                .setDescription('Teks yang ingin disebarkan')
                .setRequired(true))
        .addChannelOption(option =>
            option.setName('channel1')
                .setDescription('Pilih channel tujuan pertama')
                .setRequired(true))
        .addChannelOption(option =>
            option.setName('channel2')
                .setDescription('Pilih channel tujuan kedua (opsional)')
                .setRequired(false))
        .addChannelOption(option =>
            option.setName('channel3')
                .setDescription('Pilih channel tujuan ketiga (opsional)')
                .setRequired(false))
];

// Register Slash Command ke API Discord
const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
    try {
        console.log('Mendaftarkan slash command (/) ke Discord...');
        await rest.put(
            Routes.applicationCommands(CLIENT_ID),
            { body: commands },
        );
        console.log('Berhasil mendaftarkan command!');
    } catch (error) {
        console.error('Terjadi kesalahan saat mendaftarkan command:', error);
    }
})();

// Event saat bot berhasil menyala
client.on('ready', () => {
    console.log(`Bot berhasil online sebagai ${client.user.tag}`);
});

// Event saat command dijalankan
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'pemberitahuan') {
        // Hanya izinkan user dengan role Management (Administrator) untuk memakai command ini
        // Hapus baris di bawah ini jika semua orang boleh menggunakannya
        if (!interaction.member.permissions.has('Administrator')) {
            return interaction.reply({ content: 'Kamu tidak memiliki akses untuk command ini!', ephemeral: true });
        }

        const teks = interaction.options.getString('teks');
        const channel1 = interaction.options.getChannel('channel1');
        const channel2 = interaction.options.getChannel('channel2');
        const channel3 = interaction.options.getChannel('channel3');

        // Mengumpulkan channel yang dipilih ke dalam array dan menghapus yang kosong (null)
        const targetChannels = [channel1, channel2, channel3].filter(channel => channel !== null);

        let successCount = 0;
        let failCount = 0;

        // Tunda balasan agar bot punya waktu untuk memproses pesan ke banyak channel
        await interaction.deferReply({ ephemeral: true });

        // Mengirim pesan ke setiap channel yang dipilih
        for (const channel of targetChannels) {
            try {
                // Pastikan yang dipilih adalah text channel
                if (channel.isTextBased()) {
                    await channel.send(teks);
                    successCount++;
                } else {
                    failCount++;
                }
            } catch (error) {
                console.error(`Gagal mengirim ke ${channel.name}:`, error);
                failCount++;
            }
        }

        // Memberikan laporan ke user yang menjalankan command
        await interaction.editReply({
            content: `Pemberitahuan selesai!\n✅ Berhasil terkirim ke: **${successCount}** channel.\n❌ Gagal mengirim ke: **${failCount}** channel (Pastikan bot memiliki akses 'Send Messages' ke channel tersebut).`
        });
    }
});

client.login(TOKEN);