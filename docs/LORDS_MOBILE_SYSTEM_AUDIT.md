# KingofLords — Audit Sistem Referensi Lords Mobile

> **Status:** Initial overview retained for historical context. The current detailed source of truth is [LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md), supported by [REFERENCE_KNOWLEDGE_BASE.md](REFERENCE_KNOWLEDGE_BASE.md), [SYSTEM_INTERACTION_MAP.md](SYSTEM_INTERACTION_MAP.md), [KINGOFLORDS_CANONICAL_RULEBOOK.md](KINGOFLORDS_CANONICAL_RULEBOOK.md), and [RESEARCH_EVIDENCE_LEDGER.md](RESEARCH_EVIDENCE_LEDGER.md). If this overview conflicts with newer documents, follow the newer documents.  


> **Status:** Audit awal / design reference  
> **Tanggal audit:** 29 November 2026  
> **Repositori:** `TheChocoStudiosSub/KingofLords`  
> **Branch kerja:** `main` (atas instruksi langsung pemilik proyek)  
> **Tujuan:** Menginventarisasi sistem permainan Lords Mobile yang layak dipelajari sebagai referensi mekanik, lalu memetakan adaptasinya untuk KingofLords.

---

## 1. Ringkasan eksekutif

Lords Mobile bukan hanya permainan membangun kota. Kekuatan desainnya datang dari beberapa lapisan perkembangan yang saling terhubung:

1. **Turf / kerajaan pribadi:** pemain membangun, meningkatkan, dan mengatur bangunan.
2. **Ekonomi:** produksi, penyimpanan, konsumsi, pengumpulan, pertukaran, dan pengelolaan beberapa jenis sumber daya.
3. **Research:** pohon teknologi membuka unit, efisiensi, kapasitas, dan bonus.
4. **Militer:** komposisi pasukan, tier, counter, formasi, latihan, penyembuhan, dan komando.
5. **Hero RPG:** koleksi hero, campaign, level, skill, promosi, medal, dan formasi tim.
6. **Familiar / companion:** makhluk pendamping dengan efek permanen, skill aktif, dan kemampuan tempur.
7. **Equipment dan artifact:** beberapa jalur peningkatan atribut dengan sumber material berbeda.
8. **World map:** monster, lokasi sumber daya, wilayah musuh, benteng, dan tujuan eksplorasi.
9. **Pertempuran:** pertahanan kerajaan, serangan, rally, monster hunt, Darknest, dan perebutan titik strategis.
10. **Guild dan live events:** kerja sama, bantuan, hadiah, kompetisi terjadwal, dan perang antarkelompok.

**Kesimpulan desain:** KingofLords harus meniru *struktur keputusan dan hubungan antar-sistem*, bukan menyalin tampilan, aset, karakter, teks, kode, nama faksi, atau identitas khas Lords Mobile.

Versi testing pertama akan menjadi game strategi kerajaan **single-player offline dengan simulasi kerajaan rival berbasis AI**. Dengan pendekatan ini, hampir semua loop inti dapat diuji tanpa server. Fitur sosial dan perang pemain sungguhan dipisahkan sebagai pengembangan online di masa mendatang.

---

## 2. Prinsip ATM yang digunakan

Yang boleh dijadikan referensi desain adalah pola mekanik abstrak: pembangunan bertimer, prasyarat upgrade, produksi sumber daya, sistem counter pasukan, komposisi formasi, progresi karakter, event berkala, dan hubungan sebab-akibat antarsistem.

Yang tidak boleh disalin:
- Source code, struktur internal, atau file data proprietary Lords Mobile.
- Sprite, ilustrasi, model, animasi, ikon, UI, layout khas, logo, musik, efek suara, atau materi promosi IGG.
- Nama karakter, monster, item, cerita, dialog, faksi, dan istilah khas yang merupakan ekspresi/identitas game tersebut.
- Peta, level, stage, atau komposisi konten yang direproduksi satu per satu.

KingofLords harus memiliki nama, lore, dunia, karakter, aset, balancing, dan presentasi sendiri. Tujuannya adalah membuat game dalam genre dan kualitas sistem yang sekelas referensinya, bukan membuat replika konten.

---

## 3. Inventaris sistem Lords Mobile dan adaptasi KingofLords

### A. Akun, identitas pemain, dan progres utama

**Yang terlihat pada referensi**
- Satu profil pemain memegang kerajaan/Turf, Leader, hero, pasukan, sumber daya, equipment, progres riset, inventaris, dan aktivitas.
- Progres sering diringkas melalui level pemain, Might/power, VIP, pencapaian, gelar/title, serta ranking.
- Leader berfungsi sebagai identitas komando kerajaan dan terhubung ke bonus tertentu.
- Mail/laporan menyimpan hasil aktivitas seperti pertempuran, pengumpulan, hadiah, atau notifikasi sistem.

**Adaptasi KingofLords**
- Profil lokal pemain: nama penguasa, avatar original, level akun, reputasi/power, gelar, dan statistik.
- Satu slot save utama untuk fase testing, dengan beberapa slot save setelah sistem stabil.
- Sistem log aktivitas: pembangunan selesai, riset selesai, pasukan kembali, hasil battle, quest selesai, dan hadiah diterima.
- Tidak membuat VIP berbayar atau leaderboard uang pada versi offline. Jika dibutuhkan, VIP diganti menjadi **Renown Rank** yang didapat melalui gameplay.

**Talents, boosts, VIP, dan identitas Leader**
- Talent tree memberi poin yang dialokasikan ke bonus ekonomi atau militer. Pemain perlu memilih spesialisasi dan dapat membutuhkan loadout terpisah untuk konstruksi, riset, gathering, dan combat.
- Boost sementara (misalnya construction, research, training, army, travel, gathering, shield, anti-scout) mengubah nilai sistem untuk jangka waktu tertentu.
- VIP progression memberi convenience unlock dan bonus bertahap pada referensi. Untuk KingofLords offline, adaptasi sebagai **Renown/Command Rank** yang dibuka melalui aktivitas, bukan pembelian.
- Title, badge, avatar, castle/kingdom skin, dan profile cosmetics memberi identitas serta sebagian bisa menjadi reward, tetapi kosmetik tidak boleh mengalahkan keterbacaan gameplay.
- Semua bonus harus punya tooltip sumber, kondisi aktif, durasi, dan stacking rule yang konsisten. Bonus yang sama tidak boleh terhitung dua kali karena efek pasif dan buff.

**Prioritas:** P1 untuk talent loadout dan buff yang jelas; P2 untuk title/cosmetics/VIP-like rank.

### B. Turf / kota kerajaan dan pembangunan

Ini adalah pusat permainan. Pemain harus dapat melihat kota, memilih bangunan, membaca level dan fungsinya, memulai upgrade, melihat timer, dan menerima hasil saat timer selesai.

#### Kelompok bangunan yang ditemukan pada referensi

| Kelompok | Contoh fungsi bangunan referensi | Adaptasi di KingofLords |
|---|---|---|
| Pusat / standar | Castle, Academy, Embassy, Trading Post, Vault, Watchtower, Workshop | Keep, Grand Library, Envoy Hall, Market, Treasury, Watchtower, Forge |
| Sumber daya | Farm, Lumber Mill, Quarry, Mine, serta bangunan resource khusus | Farmstead, Lumber Yard, Stone Quarry, Iron Mine, Gold Mint |
| Militer | Barrack, Castle Wall, Infirmary, Manor | Barracks, Walls, Infirmary, Housing/Manor |
| Lanjutan | Altar, Battle Hall, Prison, Treasure Trove, Mana Chamber | War Council, Rally Hall, Prison/Tower, Royal Treasury, Arcane Chamber |
| Familiar/companion | Gym, Monsterhold, Mystic Spire, Spring | Beast Lodge, Sanctum, Summoning Spire, Spirit Spring |
| Utilitas / mode | Artifact Hall, Bazaar, Cargo Ship, Colosseum, Hero Stages, Kingdom Tycoon, Labyrinth, Sanctuary, Shelter, Synthesis Isle | Relic Hall, Merchant Caravan, Trade Harbor, Arena, Campaign Board, Fortune Wheel (opsional), Catacombs, Refuge, Garrison Shelter, Alchemy/Relic Workshop |

**Sistem pembangunan yang perlu diadaptasi**
- Setiap bangunan memiliki level, biaya, durasi, kebutuhan level Keep, dan prasyarat.
- Upgrade dapat membuka fitur atau meningkatkan parameter bangunan.
- Satu antrean konstruksi utama lebih mudah dikelola untuk testing; antrean tambahan dapat menjadi teknologi/bonus.
- Bangunan bisa menghasilkan sumber daya, membuka sistem, memperbesar kapasitas, melatih pasukan, atau meningkatkan pertahanan.
- Bangunan militer dan ekonomi harus punya trade-off ruang/slot dan prioritas.
- Upgrade selesai berdasarkan timestamp, bukan loop yang harus berjalan saat aplikasi terbuka.
- Visual bangunan berubah berdasarkan level: bentuk, atap, material, ornamen, bendera, asap, dan aktivitas sekitar.
- Bangunan yang sedang dikerjakan menunjukkan scaffolding, pekerja, atau progress visual; bangunan selesai kembali ke animasi idle.

**Penerapan awal**
- Keep / Castle sebagai syarat level kota.
- Farmstead, Lumber Yard, Quarry, Iron Mine sebagai ekonomi.
- Barracks sebagai pasukan.
- Academy sebagai riset.
- Infirmary sebagai pemulihan.
- Wall dan Watchtower untuk pertahanan.
- Market/Workshop pada fase setelah loop dasar berfungsi.

**Prioritas:** P0. Pembangunan adalah loop utama dan harus menjadi sistem pertama yang benar-benar bekerja.

### C. Ekonomi, sumber daya, inventaris, dan logistik

**Jenis resource yang terlihat di referensi** termasuk Food, Stone, Timber, Ore, Gold, serta resource sistem khusus seperti Anima, Lunite, dan Mana Ore. Ada juga premium currency dan banyak item inventaris.

**Adaptasi KingofLords**
- Resource inti: Food, Timber, Stone, Iron, Gold.
- Resource khusus belum dibuka pada versi pertama; tambahkan hanya jika punya fungsi gameplay jelas.
- Tiap resource memiliki jumlah tersimpan, kapasitas maksimum, laju produksi, laju konsumsi, dan sumber/biaya penggunaannya.
- Food dapat dikonsumsi oleh populasi dan pasukan. Jika produksi lebih rendah dari konsumsi, pemain harus merespons melalui ekonomi atau pasukan.
- Storage menentukan batas stok. Produksi yang mencapai kapasitas berhenti atau terbuang sesuai aturan yang ditampilkan dengan jelas.
- Resource bisa didapat melalui bangunan, map gathering, quest, battle reward, loot, dan perdagangan.
- Inventaris menyimpan material, equipment, item sekali pakai, potion, blueprint, dan hadiah.
- Speed-up item boleh dipertimbangkan untuk testing, tetapi tidak menjadi paksaan monetisasi.

**Aturan penting:** jangan membuat lima resource yang sebenarnya bisa diganti satu sama lain. Setiap resource harus punya kegunaan yang berbeda agar pemain punya keputusan ekonomi yang bermakna.

**Prioritas:** P0 untuk lima resource, produksi, kapasitas, biaya, dan inventory dasar; P1 untuk trade/market; P2 untuk material langka.

### D. Research / pohon teknologi

Referensi memiliki banyak kelompok riset yang membuka tier pasukan, meningkatkan efisiensi ekonomi, memperkuat pertahanan, meningkatkan kecepatan, dan membuka sistem lanjutan.

**Kategori yang perlu dipelajari**
- Economy: produksi, kapasitas, pengumpulan, dan efisiensi resource.
- Defense / Upgrade Defenses: wall, trap, dan ketahanan kota.
- Military / Upgrade Military: attack, defense, HP, tier, training, travel, healing, dan command.
- Army Leadership / Military Command: kapasitas, komposisi, pengaturan army, dan dukungan komando.
- Monster Hunt: efisiensi perburuan dan damage terhadap monster.
- Familiars / Familiar Battles: unlock companion, skill, dan efek battle.
- Gear: crafting atau equipment progression.
- Sigils: slot/efek khusus pada equipment.
- Wonder Battles / Advanced Wonder Battles: bonus mode perebutan lokasi strategis.
- Mana Awakening dan kategori lanjutan lainnya: sistem late game yang tidak perlu dibawa ke versi pertama.

**Adaptasi KingofLords**
- Gunakan research tree berbentuk node dengan dependency.
- Setiap teknologi memiliki biaya, durasi, level maksimum, prasyarat bangunan/teknologi, dan efek yang dapat dibaca sebelum diteliti.
- Cabang awal: Economy, Construction, Military, Defense, Exploration.
- Cabang Companion, Hero, Siege, Relics, dan Advanced Tactics menyusul.
- Research dapat memengaruhi sistem lain: contoh, riset Logging meningkatkan timber/hour; riset Logistics meningkatkan kapasitas ekspedisi; riset Medicine meningkatkan pemulihan pasukan.
- Sediakan antrean riset dengan timer dan sistem penyelesaian offline.

**Prioritas:** P0 untuk 5 cabang awal dan dependency dasar; P1 untuk monster/hero/relic; P2 untuk late-game specialization.

### E. Militer, komposisi pasukan, dan counter

Referensi menampilkan empat keluarga pasukan: Infantry, Ranged, Cavalry, dan Siege. Tiga unit tempur utama saling counter; Siege terutama berfungsi menghadapi wall/defense. Ada beberapa tier pasukan yang terbuka melalui progres kota dan riset. Listing resmi Google Play juga menyebut empat troop types dan enam troop formations.

**Adaptasi KingofLords**
- Empat jenis: Infantry, Archers, Cavalry, Siege.
- Counter inti: Infantry mengungguli Cavalry; Cavalry mengungguli Archers; Archers mengungguli Infantry. Siege fokus menghancurkan wall/fortification dan tidak menjadi counter universal.
- Gunakan minimal empat tier progresi, dengan atribut dan biaya meningkat secara terkontrol. Jumlah tier final ditentukan setelah balancing, bukan menyalin angka/stat Lords Mobile.
- Setiap unit memiliki HP, attack, defense, speed, range, training time, upkeep, carrying capacity, dan role.
- Pemain dapat memilih jumlah/rasio unit, bukan sekadar menekan satu tombol “train all”.
- Barracks melatih unit; Infirmary menyimpan unit terluka; unit yang tidak bisa dipulihkan dapat menjadi casualty sesuai mode dan tingkat kesulitan.
- Training queue memiliki kapasitas; riset dan bangunan memodifikasi kapasitas/durasi.
- Army preset/battalion menyimpan komposisi favorit.
- Komposisi army dibagi menjadi squad/line agar counter dan frontline jelas.
- Formasi mengubah frontline, target prioritas, perlindungan ranged, kecepatan, atau bonus situasional. Jangan membuat formasi hanya sebagai skin.
- Pertahanan kota menggunakan wall, traps/defense devices, garrison, dan pilihan komandan.

**Prioritas:** P0 untuk empat unit, counter triangle, training, healing, army composition, dan satu medan perang; P1 untuk tier lebih tinggi, siege/wall, preset, dan formasi lengkap.

### F. Hero RPG, campaign, dan Colosseum

Hero menjadi lapisan RPG terpisah dari pasukan massal. Referensi menggabungkan Hero Stages (campaign), koleksi hero, pengumpulan medal/trophy, level, rank/grade, hero skills, battle skills, dan mode Colosseum.

**Adaptasi KingofLords**
- Hero punya role, class, rarity, level, rank, XP, HP, attack, defense, speed, skill aktif, skill pasif, dan trait.
- Hero direkrut melalui fragment/medal dari campaign, quest, boss, dan pencapaian; jangan membuat salinan daftar karakter referensi.
- Progression dipisah menjadi level (XP), ascension/rank (material), dan skill upgrade (skill point/material).
- Bentuk tim campaign maksimal lima hero sebagai titik awal untuk menghormati pola team composition tanpa menyalin karakter.
- Campaign memakai stage dengan 1–3 objective/medali penyelesaian, hadiah first-clear, repeat reward, dan batas stamina jika diperlukan.
- Setiap hero memiliki fungsi taktis: tank, damage dealer, support, healer, control, scout, atau specialist.
- Battle skill pasif memberi efek saat hero masuk formasi; active skill punya cooldown/energy dan target logic.
- Ultimate harus punya animasi/telegraph dan feedback yang mudah dibaca.
- Mode arena offline memakai lineup AI dan ranking lokal, bukan leaderboard online palsu.
- Hero dapat menjadi komandan army di world battle, tetapi efeknya dibatasi dan ditampilkan.

**Prioritas:** P0 untuk 5 hero awal original, squad selection, skill aktif/pasif, dan beberapa campaign stage; P1 untuk grade/rank, loot/fragment farming, dan arena AI; P2 untuk collection luas dan seasonal hero.

### G. Familiar / beast / companion system

Referensi Familiar adalah jalur perkembangan companion yang berbeda dari hero. Familiar didapat melalui pact, rune/fragment, lalu berkembang melalui stage dan membuka skill dengan fungsi ekonomi atau militer. Beberapa punya skill support/attack dengan cooldown dan battle talent.

**Adaptasi KingofLords**
- Gunakan istilah original seperti Companion, Spirit Beast, atau Warden Beast.
- Companion memiliki rarity, level, growth stage, passive trait, active support skill, dan combat skill.
- Unlock lewat expedition, egg/hatch, boss reward, crafting, atau quest; bukan lewat salinan sistem mata uang khusus referensi.
- Companion memberikan bonus permanen kecil, skill aktif dengan cooldown, dan efek battlefield saat dibawa.
- Sediakan batas slot aktif agar pilihan companion bermakna.
- Hindari menambah sistem fragment, rune, shard, skillstone, dan resource khusus sekaligus pada early game. Pilih satu jalur material yang mudah dipahami.

**Prioritas:** P1 setelah hero dan combat inti stabil.

### H. Equipment, crafting, jewels, dan sigils

**Yang terlihat pada referensi**
- Equipment Leader memberikan boost ekonomi atau militer.
- Workshop digunakan untuk crafting/upgrade.
- Material berasal dari monster, map gathering, chest, dan sumber lain.
- Equipment memiliki slot dan grade; item bisa ditingkatkan dengan jewels/sigils dan sistem endgame seperti Mythic/Tempered/Astralite.
- Quick-swap equipment mempermudah pergantian build (misalnya economy, construction, research, combat).

**Adaptasi KingofLords**
- Gear dibagi menjadi set utility (construction/economy/research) dan battle (infantry/archer/cavalry/siege/general).
- Slot awal dibatasi menjadi weapon, armor, helm, boots, accessory.
- Material gear didapat melalui monster dan expedition. Crafting harus punya resep dan preview statistik.
- Rarity memengaruhi potensi dan jumlah modifier, bukan hanya angka besar.
- Upgrade/jewel memberi pilihan build; hindari terlalu banyak lapisan upgrade di versi testing.
- Equipment preset memungkinkan pemain berganti antara build ekonomi dan perang tanpa mengulang equip satu per satu.
- Semua bonus dihitung transparan agar pemain paham efek gear.

**Prioritas:** P1 untuk lima slot, crafting, rarity, dan preset; P2 untuk socket, rune/sigil, tempering, dan set bonus kompleks.

### I. Artifact / relic collection

Artifact Hall pada referensi adalah jalur koleksi atribut terpisah: artifact dikumpulkan, punya rarity, level, stars/enhancement, blessing, dan beberapa set memberikan bonus tambahan.

**Adaptasi KingofLords**
- Ganti menjadi Relic Archive.
- Relic adalah artefak original yang memberi efek kota, hero, pasukan, atau eksplorasi.
- Relic punya rarity, level, dan satu jalur enhancement. Jangan membawa semua layer stars/blessing/duplicate conversion sejak awal.
- Set bonus hanya diberikan jika semua bagian dikumpulkan dan syarat level tercapai.
- Cara memperoleh relic harus transparan: boss, puzzle, campaign milestone, exploration, atau crafting.

**Prioritas:** P2 setelah equipment dan combat sudah seimbang.

### J. Monster Hunt, PvE, dungeon, dan boss

Monster hunt memberi alasan pemain memanfaatkan peta dunia, resource/energy, lineup hero, dan equipment. Hadiah monster dapat menjadi sumber material equipment dan progresi.

**Adaptasi KingofLords**
- Monster muncul di lokasi/biome berbeda dengan element, armor, resist, attack pattern, dan weakness.
- Setiap hunt memakai stamina/energy atau biaya ekspedisi yang dapat dipulihkan.
- Pemain memilih squad/weapon/companion yang cocok, bukan sekadar menekan auto-win.
- Monster punya beberapa serangan telegraphed, fase HP, status effect, dan loot table.
- Loot dipakai untuk crafting, hero progression, quest, dan relic.
- Tambahkan elite monster, lair/dungeon, boss mingguan lokal, dan challenge bertingkat.
- Hasil battle bisa dimainkan ulang sebagai replay atau disajikan sebagai combat log terstruktur.

**Prioritas:** P0 untuk monster dasar + reward material + replay/result; P1 untuk boss, dungeon, dan weakness/element system.

### K. World Map, wilayah, gathering, dan ekspedisi

**Elemen peta yang ditemukan pada referensi** mencakup castle, Darknest, monster, resource tiles, Wonders, troops/army, terrain, dan titik aktivitas. Pemain dapat menjelajah, mengumpulkan resource, menyerang, scouting, mengirim army, serta menyimpan koordinat.

**Adaptasi KingofLords**
- World map terdiri dari region/biome: plains, forest, highlands, tundra, volcanic, marsh, ruins, dan sacred region.
- Map menampilkan kota pemain, kerajaan NPC, resource nodes, monster lairs, ruins, camps, forts, dan objective.
- Expedition mempunyai waktu berangkat, durasi perjalanan, waktu gathering/encounter, dan waktu kembali.
- Pasukan yang sedang dikirim tidak dapat dipakai untuk aksi lain sampai selesai atau dipanggil pulang, sesuai aturan mode.
- Node memiliki jumlah resource dan kapasitas army.
- Scouting menampilkan informasi bertingkat: lokasi, kekuatan kasar, komposisi, lalu detail jika tech/skill mencukupi.
- Bookmark, coordinate search, region overview, filter resource, dan mini-map meningkatkan usability.
- Relocation/teleport dan perpindahan region dapat menjadi mekanik strategis; pada mode offline dipakai untuk membuka region atau mengatur posisi ekspedisi, bukan memindahkan pemain ke server/kingdom lain.
- AI kingdom memiliki wilayah, power level, patroli, pembangunan, gathering, dan keputusan serangan berdasarkan jadwal simulasi.

**Prioritas:** P0 untuk map lokal, 3 biome, monster, node, NPC camp, travel timer, dan result report; P1 untuk forts/strongholds dan region control.

### L. Battle system: field battle, siege, rally, defense

Lords Mobile memiliki beberapa konteks perang yang tidak boleh dianggap satu mode sama: serangan castle, pertempuran pasukan di world map, rally/invasion, Darknest, dan perang Wonder/territory.

**Adaptasi KingofLords**
- Gunakan satu combat simulation core yang dipakai oleh beberapa mode, tetapi tiap mode punya aturan victory, objective, dan battlefield berbeda.
- **Field battle:** dua army bertemu, frontline dan backline, target, counter, morale, ability, dan retreat.
- **Siege:** army menyerang fortification; Siege unit dan siege equipment relevan.
- **Castle defense:** defender mendapat efek wall/trap/tower dan pilihan garrison.
- **Rally:** pada mode offline, party AI bergabung dengan army pemain setelah countdown. Pada online masa depan, rally menjadi koordinasi banyak pemain.
- **Monster lair/Darknest-inspired:** objective PvE berisi beberapa wave atau defender boss.
- **Wonder/fort:** mode perebutan titik dengan capture timer dan reinforcement.
- **Battle report:** tampilkan losses, wounded, survivors, damage contribution, loot, skill use, dan timeline.
- **War posture:** referensi memakai shield, Battle Fury, anti-scout, dan status kesiapan perang untuk mengatur kapan kota aman atau rentan. Adaptasi offline sebagai pilihan preparation/guard stance dengan durasi dan trade-off yang jelas; jangan membuat status aman yang tidak konsisten dengan serangan AI.
- **Leader/army status:** leader deployed, captured, protected, atau recovering dapat memengaruhi bonus dan opsi taktis. Pada mode offline, capture dibatasi pada campaign/NPC.
- **Combat replay:** simulasikan ulang berdasarkan seed + battle snapshot agar hasil dapat diaudit dan ditonton.
- Jangan menggantungkan hasil battle pada FPS/animasi. Combat simulation harus deterministik dan terpisah dari renderer.

**Prioritas:** P0 untuk field battle dan report; P1 siege, defense, rally dengan AI; P2 territory control.

### M. Defense, shelter, healing, capture, dan recovery

Referensi memiliki wall/traps, Infirmary, Shelter, Sanctuary, prison/leader capture, dan sistem recovery.

**Adaptasi KingofLords**
- Infirmary memulihkan unit wounded dengan resource dan durasi.
- Casualty permanen harus dibatasi dan diberi penjelasan sebelum pemain masuk battle berisiko.
- Shelter melindungi sebagian pasukan/leader selama periode tertentu; untuk offline single-player ini bisa menjadi sistem persiapan pertahanan.
- Sanctuary dapat menjadi sistem rescue/recovery untuk korban battle, dengan kapasitas dan cooldown.
- Prison hanya untuk pemimpin/hero NPC atau mode campaign; jangan menambah capture pemain sungguhan pada offline.
- Wall dan trap memberi pertahanan kontekstual; pemain bisa meng-upgrade, memperbaiki, dan memasang tipe pertahanan.
- Watchtower memberi intel dan peringatan sebelum serangan.

**Prioritas:** P1 untuk wounded/healing/wall; P2 sanctuary, shelter dan prison rules.

### N. Guild / aliansi dan kerja sama

Guild adalah sistem sosial dan taktis: anggota saling membantu, mengirim bantuan, membuat rally, mengikuti event, mendapatkan hadiah, dan bersaing bersama.

**Sistem yang dapat diadaptasi ketika offline**
- Guild pemain diganti menjadi **Royal Order / Council**: roster companion AI dengan role (quartermaster, scout, marshal, healer, engineer).
- Help request menjadi bantuan council yang mengurangi timer atau memberi supply terbatas.
- Rally menjadi gabungan squad pemain + unit AI.
- Guild quest menjadi order board dengan objective mingguan lokal.
- Gift/reward chest diganti menjadi contribution reward.
- Guild rank/permission dapat diwakili posisi council dan reputasi.
- Rival guild/kingdom AI dapat punya kekuatan, wilayah, dan jadwal campaign.

**Fitur yang menunggu multiplayer**
- Guild chat, direct message, invites, member management real-time.
- Reinforcement antarpemain.
- Guild gift live dari aktivitas pemain lain.
- Rally multi-pemain real-time.
- Guild versus Guild, Guild Fest bersama, Dragon Arena, dan ranking lintas akun.
- Diplomacy dan alliance antar-kelompok pemain.

**Prioritas:** P1 untuk AI Council dan quest board; P3 untuk guild multiplayer.

### O. Event, quest, dan live-ops

Referensi mengelompokkan event ke dalam beberapa ranah seperti Turf/solo, Guild, Kingdom, Monster, serta Wonder battles. Contoh nama event pada sumber publik: Solo Event, Hell Event, 24h Challenge, Guild Fest, Dragon Arena, Guild Expedition, Guild Showdown, Guild Bash, Kingdom Clash/KvK, Lords Cup, Battle Royal, Feudal War, War for the Chalice, War of Wonders, Familiar Workout, Limited Challenge, Labyrinth Alert, dan event shop/bargain.

**Pola mekanik yang layak diadaptasi**
- Event berbatas waktu dengan countdown, objective, milestone reward, dan optional leaderboard.
- Daily/weekly quest dengan progress dari kegiatan yang memang dilakukan pemain.
- Admin/Turf/Kingdom quest: objective yang disediakan sistem untuk membangun, upgrade, meneliti, melatih, gather, atau hunt. Guild quest menjadi objective kolektif.
- Achievement permanen memberi milestone reward; quest jangka pendek dan achievement jangka panjang harus punya progress track yang berbeda.
- Solo challenge: capai target research, build, train, hunt atau gather.
- Hell-style challenge: event lebih singkat dengan target progres yang lebih tinggi.
- Guild-style challenge: objective kolektif untuk Council AI pada offline.
- Kingdom clash: campaign melawan beberapa kerajaan AI.
- Arena: bracket/ranking lokal atau turnamen bertahap.
- Monster event: boss muncul pada jadwal tertentu dengan reward khusus.
- Limited challenge: rangkaian stage dengan batas percobaan/energi.
- Event history dan klaim reward harus jelas; jangan ada reward yang hilang hanya karena pemain lupa membuka panel.

**Adaptasi offline**
- Kalender event berjalan dari waktu lokal/perangkat dan dapat dimainkan setelah aplikasi dibuka.
- Quest harian/mingguan tidak menuntut login harian yang memaksa; beri grace period/catch-up.
- Ranking offline menjadi ranking skor AI/lokal dan bukan klaim ranking global.
- Semua event harus dapat dimainkan tanpa koneksi server.

**Prioritas:** P0 untuk quest dasar; P1 daily/weekly + solo challenge; P2 event campaign/arena/monster; P3 seluruh guild/kingdom competitive event setelah multiplayer ada.

### P. Mode sampingan dan resource sinks

Kategori utilitas Lords Mobile mencakup beragam mode seperti Colosseum, Hero Stages, Labyrinth, Cargo Ship, Kingdom Tycoon, Sanctuary, Shelter, Bazaar, dan sistem lainnya. Setiap mode sebaiknya punya tujuan sendiri agar tidak menjadi menu tambahan kosong.

| Pola mode | Fungsi desain | Adaptasi KingofLords |
|---|---|---|
| Hero Stages | Progression PvE berbasis squad hero | Campaign chapters |
| Colosseum | Uji lineup melawan lineup lain | Arena AI |
| Labyrinth | Eksplorasi/roguelite dan hadiah | Ruins expedition dengan pilihan jalur |
| Cargo Ship | Tukar resource dengan kebutuhan lain | Merchant caravan dengan trade rotation |
| Treasure Trove | Simpan resource untuk reward jangka waktu | Royal investment/treasury contract |
| Sanctuary | Recovery resource/unit | Rescue and recovery |
| Shelter | Lindungi aset/pasukan | Defensive preparation |
| Kingdom Tycoon / chance mode | Reward berbasis peluang dan token | Opsional; jangan jadi progression wajib |
| Bazaar / event shop | Penukaran currency dan item | Seasonal merchant |
| Synthesis / crafting island | Produksi resource/item lanjutan | Alchemy & relic crafting |

**Prioritas:** P1 untuk Merchant; P2 untuk ruins/labyrinth dan arena; P3 untuk mode peluang/seasonal.

### Q. UI, feedback, informasi, dan quality-of-life

Sistem yang tampak sederhana ini punya dampak besar pada rasa hidup dan keterbacaan game.

**Pola yang layak dipelajari**
- Countdown untuk construction, research, training, healing, expedition, dan event.
- Notifikasi saat timer selesai atau ada serangan/ekspedisi kembali.
- Activity mail/report dengan filter.
- Detail reward sebelum pemain memulai aktivitas.
- Bonus preview sebelum upgrade/crafting/research.
- Quick swap equipment dan army presets.
- Bulk/sweep action setelah stage dikuasai.
- Bookmark map coordinate.
- Combat report dan replay.
- Event calendar, countdown, quest progress, dan reward claim state.
- Batch/auto-use untuk item jika aksi repetitif terlalu banyak.
- Tooltip yang menjelaskan angka, sumber bonus, dan syarat aktif.

**Adaptasi KingofLords:** setiap tombol aksi harus memberi preview biaya, durasi, hasil, dan prasyarat. Jangan menyembunyikan informasi penting di beberapa submenu.

**Prioritas:** P0 untuk timer, report, tooltips, preview biaya/durasi, notifikasi; P1 untuk preset, filter, replay; P2 untuk bulk action dan automation.

### R. Monetisasi dan sistem premium

Lords Mobile adalah game free-to-play dengan premium currency, paket, item khusus, dan beberapa subscription/perk. Sistem tersebut merupakan bagian model bisnis, tetapi **tidak otomatis layak dimasukkan** ke KingofLords.

**Keputusan KingofLords testing**
- Jangan menambahkan real-money purchase, loot box berbayar, subscription, atau pay-to-win.
- Jika butuh premium-like currency untuk menguji economy, jadikan currency fiksi yang didapat dari gameplay dan tidak dijual.
- Hindari time gate yang sengaja dibuat menyiksa untuk mendorong pembelian speed-up.
- Monetisasi baru dibahas terpisah setelah game terbukti menyenangkan, stabil, dan punya scope rilis yang jelas.

---

## 4. Core loop yang harus dibangun

### Loop kerajaan
Kumpulkan resource → pilih kebutuhan → bangun/upgrade → buka fitur/kapasitas → produksi lebih baik → buka wilayah atau tantangan baru.

### Loop militer
Riset → rekrut dan latih → susun lineup → ekspedisi/serang → dapat resource/material/renown → pulihkan pasukan → tingkatkan army.

### Loop hero
Mainkan campaign → dapat XP/medal/material → level/promote hero → buka skill → bentuk squad lebih baik → taklukkan stage/boss lebih sulit.

### Loop eksplorasi
Pilih region → scout lokasi → pilih squad/army → berangkat dengan travel timer → battle/gather/loot → kembali → gunakan hasilnya untuk progression.

### Loop jangka panjang
Bangun kota yang makin kompleks → spesialisasi riset dan army → lengkapi hero/gear/companion/relic → kalahkan boss/kerajaan rival → buka region dan challenge baru.

Semua loop harus saling memberi input. Contoh: monster hunt menyediakan material gear; gear memperkuat hero/army; army membuka lokasi gathering yang lebih berbahaya; material dari lokasi baru membuka upgrade bangunan atau riset.

---

## 5. Sistem waktu dan simulasi saat game ditutup

Karena testing pertama offline, tidak ada server yang menjalankan simulasi 24 jam. Dunia dibuat terasa berjalan dengan **timestamp-based simulation**.

Setiap aktivitas menyimpan:
- `startedAt`
- `completesAt`
- `activityType`
- `targetId`
- `costPaid`
- `status`

Saat game dibuka:
1. Muat save dan validasi schema.
2. Baca waktu terakhir save dan waktu sekarang.
3. Hitung durasi offline.
4. Selesaikan aktivitas yang waktu akhirnya sudah lewat.
5. Hitung produksi resource selama periode offline, dibatasi storage cap.
6. Hitung konsumsi/upkeep dan efek yang benar-benar harus berjalan.
7. Simulasikan AI dan event berdasarkan interval yang terlewati.
8. Simpan hasil transaksi sebelum menampilkan reward.

**Aturan desain**
- Jangan memperbarui setiap detik jika cukup menggunakan formula elapsed-time.
- Renderer/animasi visual berjalan terpisah dari ekonomi dan combat simulation.
- Simulasi combat memakai seed dan snapshot supaya hasil bisa direplay.
- Perubahan jam perangkat dapat dimanipulasi dalam mode offline. Untuk testing ini diterima; ketika multiplayer dibuat, timer kompetitif harus dipindahkan ke server authoritative.
- Simulasi harus membatasi elapsed time maksimum atau menangani clock rollback dengan aturan yang konsisten agar save tidak rusak.

---

## 6. Rekomendasi prioritas implementasi

### P0 — Vertical slice yang dapat dimainkan

| Sistem | Kriteria selesai |
|---|---|
| Kota/Turf | Pemain dapat melihat, memilih, dan meng-upgrade bangunan |
| Keep progression | Level Keep membuka kebutuhan dan batas bangunan |
| Resource | 5 resource punya produksi, storage, biaya, dan konsumsi |
| Timer | Build, research, dan training selesai sesuai timestamp |
| Research | 5 cabang awal punya node dan efek yang benar-benar mengubah gameplay |
| Troops | 4 jenis unit, counter, training, army composition |
| Hero | 5 hero original, level, skill aktif/pasif, squad |
| Battle | 1 field battle yang deterministik dan punya replay/report |
| PvE | Monster/camp AI memberi material dan resource |
| World map | 3 biome, resource node, monster, camp, travel timer |
| Save | Autosave, load, backup, migration version, corrupt-save handling |
| Offline progression | Progress dihitung saat aplikasi dibuka kembali |
| Performance | Target uji 30 FPS dengan budget RAM terukur di laptop 4 GB |

### P1 — Sistem pendalaman

- Equipment, crafting, material drop, dan equipment preset.
- Infirmary, wounded/casualty rules, wall, trap, watchtower.
- Companion/familiar.
- Merchant caravan/trading.
- Daily/weekly quests dan solo events.
- Hero campaign lebih luas, boss dengan beberapa fase.
- AI Royal Council, quest kolektif, dan rally AI.
- Region control dan fort.

### P2 — Endgame dan variasi mode

- Relic/artifact collection dan set bonus.
- Arena AI dan tournament.
- Dungeon/labyrinth/roguelite.
- Multi-wave lair dan elite monster.
- Advanced research specialization.
- Formasi lebih banyak, unit tier lanjutan, siege warfare.
- Event campaign musiman dan achievement collection.

### P3 — Hanya setelah mode online benar-benar direncanakan

- Akun cloud dan cross-device sync.
- Guild/alliances antarpemain.
- Chat, friend list, direct message, invitations.
- Real player reinforcement dan multi-player rallies.
- PvP castle attack dan territory wars antarpemain.
- Kingdom vs Kingdom, Guild Fest bersama, Dragon Arena, dan global rankings.
- Server-authoritative battle, anti-cheat, moderation, telemetry, matchmaking.

---

## 7. Batas scope agar game tidak menjadi kumpulan menu kosong

Tidak semua sistem harus ada di build pertama. Urutan yang disarankan:
1. Selesaikan satu loop pembangunan dan ekonomi.
2. Sambungkan research ke ekonomi.
3. Sambungkan training ke army.
4. Selesaikan satu combat mode yang benar-benar playable.
5. Tambahkan world map yang memberi alasan untuk battle/gather.
6. Tambahkan hero campaign.
7. Tambahkan gear, companion, dan event setelah loop inti stabil.

Jangan membangun 20 panel yang hanya berisi placeholder. Lebih baik 6 sistem yang benar-benar saling memengaruhi daripada 30 tombol tanpa mekanik.

---

## 8. Risiko desain yang perlu diawasi

- **Feature bloat:** terlalu banyak sistem progression sejak awal membuat pemain bingung dan development tidak selesai.
- **Resource bloat:** banyak currency tanpa fungsi beda menciptakan grind, bukan keputusan.
- **Timer fatigue:** waktu tunggu panjang tanpa pilihan strategi membuat game terasa seperti tugas.
- **Stat inflation:** banyak boost dari hero, gear, relic, research, companion, title, dan formation dapat membuat balancing tidak terbaca.
- **AI palsu:** kingdom rival harus punya ekonomi, unit, tujuan, dan aturan yang konsisten, bukan sekadar angka musuh yang muncul saat dibutuhkan.
- **Offline clock abuse:** bisa diterima untuk single-player testing, tetapi tidak boleh menjadi sumber kebenaran pada multiplayer.
- **Animation cost:** animasi kota dan pasukan harus menggunakan sprite atlas, culling, batas jumlah unit aktif, dan frame cap. Animasi dekoratif tidak boleh menghabiskan budget CPU.
- **Save corruption:** save perlu schema version, backup, atomic write, dan test migrasi sebelum auto-update.
- **IP similarity:** jangan menyalin aset, tampilan khas, daftar hero/monster, nama, UI atau konten ekspresif Lords Mobile.

---

## 9. Kriteria audit dan pengujian

Audit ini tidak dianggap selesai pada level implementasi sampai setiap sistem yang masuk build memiliki acceptance test. Minimal:

1. Upgrade bangunan memotong resource tepat satu kali.
2. Upgrade tidak dapat dimulai bila resource/prasyarat tidak cukup.
3. Timer tetap benar saat aplikasi ditutup dan dibuka lagi.
4. Produksi offline tidak melebihi kapasitas storage.
5. Research benar-benar mengubah nilai sistem yang dituju.
6. Troop counter memengaruhi hasil battle secara konsisten.
7. Healing tidak dapat melebihi kapasitas Infirmary.
8. Hero skill aktif mengikuti cooldown/energy.
9. Reward battle hanya diberikan satu kali.
10. Reload/replay battle menghasilkan outcome yang sama untuk seed dan snapshot yang sama.
11. Save backup dapat dipulihkan.
12. Update game tidak menghapus save.
13. Perubahan schema dapat memigrasikan save lama dengan aman.
14. Game tetap playable tanpa koneksi internet.
15. Performa diuji pada perangkat target 4 GB RAM, bukan hanya pada mesin development.

---

## 10. Sumber referensi dan tingkat keyakinan

Audit ini menggunakan sumber publik yang tersedia pada 29 November 2026. Listing toko resmi dipakai untuk memverifikasi pilar fitur secara garis besar. Wiki komunitas dan guide pihak ketiga dipakai untuk inventaris dan penjelasan mekanik yang lebih rinci. Wiki komunitas bisa tertinggal dari build terbaru; angka, nama fitur aktif, jadwal, dan aturan spesifik harus diverifikasi lagi pada client Lords Mobile terbaru sebelum dipakai untuk balancing.

### Sumber utama
- [Lords Mobile: Kingdom Wars — Google Play listing](https://play.google.com/store/apps/details?id=com.igg.android.lordsmobile) — listing resmi; menyebut pembangunan kerajaan, research, troop types/formations, hero team, artifacts, guild, dan mode perang.
- [Lords Mobile Wiki — Buildings](https://lordsmobile.fandom.com/wiki/Category:Buildings) — kelompok bangunan dan utility.
- [Lords Mobile Wiki — Events](https://lordsmobile.fandom.com/wiki/Category:Events) — klasifikasi dan katalog event.
- [Lords Mobile Wiki — Research](https://lordsmobile.fandom.com/wiki/Research) — cabang dan fungsi riset.
- [Lords Mobile Wiki — Troop](https://lordsmobile.fandom.com/wiki/Troop) — troop types, tier, atribut, counter, dan penggunaan unit.
- [Lords Mobile Wiki — Hero](https://lordsmobile.fandom.com/wiki/Hero) — koleksi hero, progression, skills, command dan stage.
- [Lords Mobile Wiki — Familiar](https://lordsmobile.fandom.com/wiki/Familiar) — companion, pact, growth, dan skill.
- [Lords Mobile Wiki — Equipment](https://lordsmobile.fandom.com/wiki/Equipment) — gear, crafting, grade, jewel/sigil, dan set.
- [Lords Mobile Wiki — Artifact](https://lordsmobile.fandom.com/wiki/Artifact) — artifact collection, level, star, blessing dan set.
- [Lords Mobile Wiki — Kingdom Map](https://lordsmobile.fandom.com/wiki/Kingdom_Map) — terrain, castles, darknests, monsters, resources, wonders dan map objects.
- [Lords Mobile Wiki — Monster Hunting](https://lordsmobile.fandom.com/wiki/Monster_Hunting) — energy dan monster hunt.
- [Lords Mobile Wiki — FAQ](https://lordsmobile.fandom.com/wiki/Frequently_Asked_Questions_(FAQ)) — gathering, rally, hero, troop dan fitur dasar.
- [Lords Mobile Wiki — Battle Hall](https://lordsmobile.fandom.com/wiki/Battle_Hall) — battalion/army composition.
- [Lords Mobile Wiki — Solo Event](https://lordsmobile.fandom.com/wiki/Solo_Event) — event solo dengan phase dan reward.
- [Lords Tools — Event Calendar](https://lordstools.com/event-calendar) — referensi event cycle yang dikomunitaskan; jadwal harus dicek lagi.
- [Lords Atlas — Artifacts Guide](https://lordsmobile.win/en/guides/artifacts-guide) — snapshot katalog artifact; bukan jaminan seluruh item masih tersedia.

### Catatan validasi
- Fitur inti seperti build/research/train/hero, empat troop types, enam formasi, artifact, dan guild warfare dikonfirmasi pada listing resmi Google Play.
- Detail building, research tree, troop tier, familiar, equipment, event taxonomy, dan world map banyak bersumber dari wiki komunitas.
- Tidak semua fitur referensi harus masuk KingofLords. Prioritas di atas adalah rekomendasi desain internal, bukan klaim bahwa semua sistem Lords Mobile wajib ditiru.

---

## 11. Keputusan desain sementara untuk KingofLords

1. **Genre:** kingdom strategy + hero RPG + tactical army combat.
2. **Mode testing:** single-player offline, AI simulates rival kingdoms and council support.
3. **Visual:** 2D top-down/isometric-inspired fantasy; art direction, assets, UI, map, and characters are original.
4. **Progression:** city → economy → research → troops/heroes → exploration → battle rewards → stronger city.
5. **Time:** timestamp-based construction/research/training/travel/offline production.
6. **Architecture direction:** lightweight Canvas 2D + Tauri desktop shell remains a candidate, subject to a separate performance and packaging proof. No Godot or Unity dependency is assumed.
7. **Updates:** game versioning and updater stay separate from save data; updates must preserve user saves.
8. **Online future:** all player-versus-player/social functions stay out of the offline prototype until a viable backend and operating budget exist.

**Audit status:** Inventory and adaptation plan documented. This is not yet a playable implementation. The next engineering milestone is a thin vertical slice proving city rendering, resource production, construction timer, save/load, and offline progression before adding the wider feature set.
