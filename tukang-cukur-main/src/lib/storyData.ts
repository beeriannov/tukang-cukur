import type { StoryScene } from '@/types/game';

export function buildOpeningScene(playerName: string): StoryScene {
  const name = playerName?.trim() || 'Pemula Barber';
  return {
    id: 'opening-cinematic',
    title: 'Babak 1 — Mimpi di Kursi Pertama',
    tag: 'CINEMATIC OPENING',
    lines: [
      {
        id: 'op-1',
        speaker: 'narator',
        speakerName: 'Narator',
        roleLabel: 'Suara Hati',
        emotion: 'serious',
        text: 'Setiap orang punya mimpi. Ada yang pengen cepat kaya, ada yang pengen terkenal. Tapi buat gue, semuanya dimulai dari satu hal sederhana... punya barbershop sendiri.',
        voiceUrl: '/audio/vo/opening/op-1-narator.mp3',
      },
      {
        id: 'op-2',
        speaker: 'narator',
        speakerName: 'Narator',
        roleLabel: 'Pengenalan',
        emotion: 'neutral',
        text: `Malam ini hujan turun tipis di Bekasi. Nama gue ${name}. Modal cuma nekat, semangat belajar, dan satu kesempatan kerja di kios cukur kecil pinggir jalan.`,
        voiceUrl: '/audio/vo/opening/op-2-intro.mp3',
      },
      {
        id: 'op-3',
        speaker: 'owner',
        speakerName: 'Pak Raka',
        roleLabel: 'Pemilik Barbershop',
        emotion: 'serious',
        text: 'Oke, mulai besok kamu pegang kursi depan. Saya nggak minta langsung jago, yang penting jujur, bersih, dan jangan sampai bikin pelanggan kapok.',
        voiceUrl: '/audio/vo/opening/op-3-owner.mp3',
      },
      {
        id: 'op-4',
        speaker: 'mentor',
        speakerName: 'Bang Joko',
        roleLabel: 'Mentor Senior',
        emotion: 'joke',
        text: 'Lu anak baru yang kemarin ngelamar kerja itu, kan? Tenang, tangan lu belum gemeteran kok... belum.',
        voiceUrl: '/audio/vo/opening/op-4-mentor.mp3',
      },
      {
        id: 'op-5',
        speaker: 'player',
        speakerName: name,
        roleLabel: 'Kamu',
        emotion: 'happy',
        text: 'Iya, Bang! Saya serius mau belajar jadi barber beneran dari nol.',
        voiceUrl: '/audio/vo/opening/op-5-player.mp3',
      },
      {
        id: 'op-6',
        speaker: 'mentor',
        speakerName: 'Bang Joko',
        roleLabel: 'Mentor Senior',
        emotion: 'serious',
        text: 'Bagus. Sebelum lu pegang clipper, gue mau tes dulu. Menurut lu, apa yang bikin pelanggan mau balik lagi?',
        voiceUrl: '/audio/vo/opening/op-6-question.mp3',
        choices: [
          {
            id: 'cheap',
            label: 'A. Harga murah',
            replySpeaker: 'mentor',
            replySpeakerName: 'Bang Joko',
            replyEmotion: 'joke',
            replyText: 'Harga murah itu cuma bikin ramai hari pertama. Kalau potongannya miring, besok mereka pindah ke seberang!',
            effect: { xp: 25, mentorRelationship: 5, toast: 'Hubungan Mentor +5 · +25 XP' },
          },
          {
            id: 'quality',
            label: 'B. Hasil cukur bagus',
            replySpeaker: 'mentor',
            replySpeakerName: 'Bang Joko',
            replyEmotion: 'proud',
            replyText: 'Nah, itu dasar paling kuat! Tangan presisi bikin orang percaya. Nanti gue ajarin gradasi sampai mulus.',
            effect: { xp: 50, reputation: 3, mentorRelationship: 15, toast: 'Hubungan Mentor +15 · Reputasi +3 · +50 XP' },
          },
          {
            id: 'comfort',
            label: 'C. Pelayanan yang bikin nyaman',
            replySpeaker: 'mentor',
            replySpeakerName: 'Bang Joko',
            replyEmotion: 'happy',
            replyText: 'Cerdas! Orang datang buat potong rambut, tapi balik lagi karena merasa dihargai dan betah di kursi lu.',
            effect: { xp: 45, reputation: 4, mentorRelationship: 12, toast: 'Hubungan Mentor +12 · Reputasi +4 · +45 XP' },
          },
        ],
      },
      {
        id: 'op-7',
        speaker: 'mentor',
        speakerName: 'Bang Joko',
        roleLabel: 'Mentor Senior',
        emotion: 'happy',
        text: 'Yuk, buka pintu toko! Pelanggan pertama sebentar lagi datang. Tunjukin hasil latihan lu.',
        voiceUrl: '/audio/vo/opening/op-7-start.mp3',
      },
    ],
  };
}

export const STORY_EVENTS: StoryScene[] = [
  {
    id: 'event-slow-day',
    title: 'Obrolan Saat Toko Sepi',
    tag: 'KEJADIAN HARIAN',
    lines: [
      {
        id: 'ev-slow-1',
        speaker: 'coworker',
        speakerName: 'Rizky',
        roleLabel: 'Rekan Barber',
        emotion: 'joke',
        text: 'Bang, siang ini adem banget ya... saking sepinya, kipas angin aja kelihatan capek muter sendiri.',
        voiceUrl: '/audio/vo/events/slow-1.mp3',
      },
      {
        id: 'ev-slow-2',
        speaker: 'mentor',
        speakerName: 'Bang Joko',
        roleLabel: 'Mentor Senior',
        emotion: 'happy',
        text: 'Namanya juga usaha. Pas sepi gini waktu paling pas buat bersihin alat, latihan fade, atau aktifin promo diskon 15% biar warga mampir.',
        voiceUrl: '/audio/vo/events/slow-2.mp3',
      },
    ],
  },
  {
    id: 'event-supplier-offer',
    title: 'Tawaran Supplier Pomade',
    tag: 'PELUANG BISNIS',
    lines: [
      {
        id: 'ev-sup-1',
        speaker: 'supplier',
        speakerName: 'Koh Hendra',
        roleLabel: 'Supplier Grooming',
        emotion: 'happy',
        text: 'Halo Bos! Saya bawa stok pomade water-based edisi baru. Kalau ambil paket display hari ini, harganya cuma Rp250.000 — langsung ningkatin citra toko!',
        voiceUrl: '/audio/vo/events/sup-1.mp3',
        choices: [
          {
            id: 'buy-stock',
            label: 'Ambil Paket Display (-Rp250.000, +6 Rep)',
            replySpeaker: 'supplier',
            replySpeakerName: 'Koh Hendra',
            replyEmotion: 'proud',
            replyText: 'Mantap! Pelanggan pasti suka lihat rak grooming toko kamu makin lengkap.',
            effect: { cash: -250000, reputation: 6, xp: 40, toast: 'Stok pomade dibeli! Reputasi +6 · +40 XP' },
          },
          {
            id: 'skip-stock',
            label: 'Nanti dulu, hemat kas dulu',
            replySpeaker: 'supplier',
            replySpeakerName: 'Koh Hendra',
            replyEmotion: 'neutral',
            replyText: 'Siap Bos, nggak masalah. Kalau sudah siap kabari saya aja ya.',
            effect: { toast: 'Kas aman untuk operasional.' },
          },
        ],
      },
    ],
  },
  {
    id: 'event-competitor',
    title: 'Kompetitor Baru Buka di Sebelah',
    tag: 'KONFLIK BISNIS',
    lines: [
      {
        id: 'ev-comp-1',
        speaker: 'owner',
        speakerName: 'Pak Raka',
        roleLabel: 'Pemilik Barbershop',
        emotion: 'surprised',
        text: 'Gawat, dua blok dari sini ada barbershop baru pasang spanduk promo besar-besaran. Kita harus cepat nentuin strategi!',
        voiceUrl: '/audio/vo/events/comp-1.mp3',
        choices: [
          {
            id: 'focus-quality',
            label: 'Fokus kualitas & pelayanan VIP (+5 Rep)',
            replySpeaker: 'mentor',
            replySpeakerName: 'Bang Joko',
            replyEmotion: 'proud',
            replyText: 'Setuju! Perang harga cuma bikin capek. Kualitas potongan dan kenyamanan yang bikin kita menang jangka panjang.',
            effect: { reputation: 5, xp: 60, mentorRelationship: 10, toast: 'Strategi Kualitas! Reputasi +5 · Mentor +10' },
          },
          {
            id: 'local-marketing',
            label: 'Pasang konten & promo lokal (-Rp200.000, +8 Rep)',
            replySpeaker: 'owner',
            replySpeakerName: 'Pak Raka',
            replyEmotion: 'happy',
            replyText: 'Langkah bagus! Nama toko kita langsung kembali ramai dibicarakan di sekitar sini.',
            effect: { cash: -200000, reputation: 8, xp: 75, toast: 'Promosi lokal jalan! Reputasi +8 · +75 XP' },
          },
        ],
      },
    ],
  },
  {
    id: 'event-salary-raise',
    title: 'Karyawan Minta Kenaikan Gaji',
    tag: 'KONFLIK SDM',
    lines: [
      {
        id: 'ev-sal-1',
        speaker: 'coworker',
        speakerName: 'Rizky',
        roleLabel: 'Karyawan Barber',
        emotion: 'serious',
        text: 'Bang, maaf ganggu bentar. Belakangan toko makin rame dan kebutuhan juga naik. Boleh nggak ya saya dapat penyesuaian gaji atau bonus?',
        voiceUrl: '/audio/vo/events/sal-1.mp3',
        choices: [
          {
            id: 'approve-bonus',
            label: 'Kasih bonus apresiasi (-Rp200.000, +8 Rep, +15 Mentor)',
            replySpeaker: 'coworker',
            replySpeakerName: 'Rizky',
            replyEmotion: 'happy',
            replyText: 'Makasih banyak, Bang! Saya makin semangat jaga kualitas potongan buat pelanggan kita.',
            effect: { cash: -200000, reputation: 8, xp: 60, mentorRelationship: 15, toast: 'Tim makin solid! Reputasi +8 · +60 XP' },
          },
          {
            id: 'promise-later',
            label: 'Tunda dulu sampai target cabang tercapai',
            replySpeaker: 'coworker',
            replySpeakerName: 'Rizky',
            replyEmotion: 'disappointed',
            replyText: 'Oh iya, Bang... paham kok. Semoga bulan depan targetnya bisa tembus ya.',
            effect: { xp: 20, mentorRelationship: -5, toast: 'Kas aman, tapi motivasi tim perlu dijaga.' },
          },
        ],
      },
    ],
  },
  {
    id: 'event-coworker-conflict',
    title: 'Selisih Paham Antarpegawai',
    tag: 'KEJADIAN HARIAN',
    lines: [
      {
        id: 'ev-conf-1',
        speaker: 'coworker',
        speakerName: 'Rizky',
        roleLabel: 'Rekan Barber',
        emotion: 'angry',
        text: 'Bang, tadi clipper cadangan dipakai tapi nggak ditaruh balik di charger. Pas pelanggan duduk, baterainya malah mati!',
        voiceUrl: '/audio/vo/events/conf-1.mp3',
      },
      {
        id: 'ev-conf-2',
        speaker: 'mentor',
        speakerName: 'Bang Joko',
        roleLabel: 'Mentor Senior',
        emotion: 'serious',
        text: 'Kecil sih masalahnya, tapi kalau dibiarkan bisa bikin suasana kerja nggak enak. Menurut lu gimana nyelesaiinnya?',
        voiceUrl: '/audio/vo/events/conf-2.mp3',
        choices: [
          {
            id: 'mediate-sop',
            label: 'Buat aturan rapiin alat bareng (+50 XP, +5 Rep)',
            replySpeaker: 'mentor',
            replySpeakerName: 'Bang Joko',
            replyEmotion: 'proud',
            replyText: 'Dewasa banget sikap lu. Barbershop profesional memang dimulai dari disiplin kecil kayak gini.',
            effect: { xp: 50, reputation: 5, mentorRelationship: 10, toast: 'SOP disiplin alat diterapkan! +5 Rep' },
          },
          {
            id: 'buy-extra-charger',
            label: 'Beli charger cadangan (-Rp120.000, +70 XP)',
            replySpeaker: 'owner',
            replySpeakerName: 'Pak Raka',
            replyEmotion: 'happy',
            replyText: 'Solusi praktis! Nggak ada lagi drama rebutan charger pas jam sibuk.',
            effect: { cash: -120000, xp: 70, reputation: 4, toast: 'Charger cadangan dibeli! +70 XP' },
          },
        ],
      },
    ],
  },
];

export interface LiveReaction {
  speaker: 'customer' | 'mentor';
  speakerName: string;
  text: string;
  mentorTip: string;
  mood: 'great' | 'good' | 'warn';
}

export function getPostCutReaction(
  customerName: string,
  serviceName: string,
  score: number
): LiveReaction {
  if (score >= 90) {
    return {
      speaker: 'customer',
      speakerName: customerName,
      text: `Gila sih, ${serviceName}-nya rapi banget! Langsung jadi langganan gue ini mah.`,
      mentorTip: 'Bang Joko: "Gradasi mulus, tangan tenang. Pertahanin standar kayak gini!"',
      mood: 'great',
    };
  }
  if (score >= 75) {
    return {
      speaker: 'customer',
      speakerName: customerName,
      text: `Oke banget hasilnya, pas sama yang gue mau. Makasih ya Bang!`,
      mentorTip: 'Bang Joko: "Sudah cakep. Tinggal haluskan dikit lagi finishing-nya biar makin kelas."',
      mood: 'good',
    };
  }
  if (score >= 55) {
    return {
      speaker: 'customer',
      speakerName: customerName,
      text: `Lumayan lah, walau bagian sampingnya masih agak kurang rata dikit.`,
      mentorTip: 'Bang Joko: "Nggak apa-apa, jangan buru-buru pas garis hijau lewat tengah."',
      mood: 'warn',
    };
  }
  return {
    speaker: 'customer',
    speakerName: customerName,
    text: `Waduh Bang, ini agak kependekan deh... lain kali lebih hati-hati ya.`,
    mentorTip: 'Bang Joko: "Setiap barber pernah gagal. Fokusin napas dan perhatiin tempo clipper lu."',
    mood: 'warn',
  };
}
