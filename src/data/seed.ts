import { AppDatabase, BuildingWork, Conversation, ChatMessage, FeedPost, FeeCampaign, NotificationItem, TenantPayment, UserAccount } from '../types';

export const ASSETS = {
  facade: '/assets/aistudio/1798708385034_df9dde34.jpg',
  courtyard: '/src/assets/images/post_courtyard_fete_1798823273230.jpg',
  elevator: '/src/assets/images/post_elevator_work_1798823275822.jpg',
  roof: '/src/assets/images/post_roof_terrace_1798823275142.jpg',
  hall: '/src/assets/images/post_hall_plants_1798823274752.jpg',
};

const AVATAR_COLORS = [
  '#8C3B30', // brique
  '#4A5D52', // sauge foncé
  '#6B5344', // brun chaud
  '#4B5B6B', // ardoise
  '#8A6238', // ocre
  '#5A4B5C', // prune douce
  '#3F5E5D', // eucalyptus
  '#7A4848', // terracotta sombre
];

const TENANT_NAMES = [
  'Nadia Benali', 'Thomas Lefèvre', 'Camille Moreau', 'Karim Haddad', 'Sophie Laurent',
  'Julien Mercier', 'Amina Mansouri', 'Pierre Dubois', 'Claire Fontaine', 'Mehdi Cherif',
  'Élodie Girard', 'Antoine Chevalier', 'Salima Bouzid', 'Lucas Bernard', 'Inès Rahmani',
  'Marc Petit', 'Hélène Rousseau', 'Youssef Kaci', 'Marie-Claire Garnier', 'Romain Faure',
  'Leila Toumi', 'Sébastien Blanc', 'Chloé Moulin', 'Rachid Ouali', 'Valérie Andre',
  'Nicolas Perrin', 'Samira Meziane', 'Benoît Colin', 'Pauline Gautier', 'Omar Brahimi',
  'Céline Barbier', 'David Arnaud', 'Farida Hamdi', 'Alexandre Lemaire', 'Manon Giraud',
  'François Dupuy', 'Meriem Saidi', 'Guillaume Noel', 'Sandrine Meyer', 'Stéphane Roux',
];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function buildUsers(): UserAccount[] {
  const now = Date.now();
  const admin: UserAccount = {
    id: 'admin54',
    password: 'Bâtiment54',
    role: 'admin',
    fullName: 'Syndic Bâtiment 54',
    apartment: 'Administration',
    floor: 0,
    phone: '01 42 54 00 00',
    email: 'syndic@batiment54.fr',
    avatarColor: '#A63D32',
    isOnline: true,
    lastSeenAt: now,
    bio: 'Gestion quotidienne, travaux, cotisations et informations officielles de la copropriété.',
  };

  const tenants: UserAccount[] = TENANT_NAMES.map((fullName, index) => {
    const num = String(index + 1).padStart(2, '0');
    const floor = Math.min(9, Math.floor((index * 9) / 40) + 1); // 40 appts distributed across floors 1..9
    const onlineSet = new Set([0, 1, 2, 3, 5, 7, 9, 12, 16, 20, 24, 31]);
    const isOnline = onlineSet.has(index);
    const phoneSuffix = `${String(10 + ((index * 7) % 85)).padStart(2, '0')} ${String(20 + ((index * 11) % 75)).padStart(2, '0')}`;
    const slug = fullName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z]+/g, '.');

    return {
      id: `appt${num}`,
      password: 'voisin54',
      role: 'tenant',
      fullName,
      apartment: `Appt ${num}`,
      floor,
      phone: `06 54 ${num} ${phoneSuffix}`,
      email: `${slug}@batiment54.fr`,
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
      isOnline,
      lastSeenAt: isOnline ? now - (index % 5) * 60000 : now - (index + 1) * 28 * 60000,
    };
  });

  return [admin, ...tenants];
}

function buildWorks(): BuildingWork[] {
  const now = Date.now();
  return [
    {
      id: 'work_elevator',
      title: "Modernisation de l'ascenseur principal",
      description:
        "Remplacement de la motorisation, des portes palières en inox brossé et mise aux normes accessibilité. L'appareil reste accessible par créneaux en soirée pendant les finitions.",
      category: 'Équipements communs',
      status: 'completed',
      startDate: '2026-10-12',
      endDate: '2026-12-18',
      budget: 28400,
      contractor: 'Atelier Ascenseurs Lyon & Paris',
      progress: 100,
      media: [{ id: 'wm1', type: 'image', url: ASSETS.elevator, caption: 'Hall rénové et nouvelles portes palières' }],
      createdAt: now - 45 * DAY,
      updatedAt: now - 2 * DAY,
    },
    {
      id: 'work_roof',
      title: 'Étanchéité de la toiture-terrasse',
      description:
        "Réfection de la membrane d'étanchéité et contrôle des évacuations d'eaux pluviales avant l'hiver. Accès au toit strictement réservé à l'équipe technique de 8h à 17h.",
      category: 'Toiture & façade',
      status: 'in_progress',
      startDate: '2026-12-27',
      endDate: '2027-01-19',
      budget: 19200,
      contractor: 'Couverture & Zinc Delacroix',
      progress: 58,
      media: [{ id: 'wm2', type: 'image', url: ASSETS.roof, caption: 'Pose des dalles de protection sur le côté sud' }],
      createdAt: now - 9 * DAY,
      updatedAt: now - 6 * HOUR,
    },
    {
      id: 'work_intercom',
      title: 'Mise à jour des interphones et badges vigik',
      description:
        "Installation d'une nouvelle platine vidéo côté cour et programmation de nouveaux badges d'entrée. Une permanence aura lieu dans le hall le samedi matin pour la remise.",
      category: 'Sécurité',
      status: 'planned',
      startDate: '2027-02-04',
      endDate: '2027-02-12',
      budget: 6800,
      contractor: 'Sécurimmo Solutions',
      progress: 10,
      media: [{ id: 'wm3', type: 'image', url: ASSETS.hall, caption: 'Hall principal où sera posée la platine' }],
      createdAt: now - 4 * DAY,
      updatedAt: now - 4 * DAY,
    },
  ];
}

function buildCampaignsAndPayments(tenants: UserAccount[]): { campaigns: FeeCampaign[]; payments: TenantPayment[] } {
  const now = Date.now();
  const campaigns: FeeCampaign[] = [
    {
      id: 'camp_annual_2027',
      title: 'Cotisation annuelle fonds de réserve 2027',
      description: "Provision réglementaire annuelle pour l'entretien pluriannuel des parties communes.",
      type: 'annual',
      amount: 180,
      periodLabel: 'Année 2027',
      dueDate: '2027-01-31',
      createdAt: now - 14 * DAY,
    },
    {
      id: 'camp_monthly_2027_01',
      title: 'Charges courantes — Janvier 2027',
      description: "Eau froide, nettoyage des escaliers, électricité du hall et contrat d'ascenseur.",
      type: 'monthly',
      amount: 65,
      periodLabel: 'Janvier 2027',
      dueDate: '2027-01-10',
      createdAt: now - 6 * DAY,
    },
    {
      id: 'camp_monthly_2026_12',
      title: 'Charges courantes — Décembre 2026',
      description: 'Charges mensuelles ordinaires du mois de décembre 2026.',
      type: 'monthly',
      amount: 65,
      periodLabel: 'Décembre 2026',
      dueDate: '2026-12-10',
      createdAt: now - 36 * DAY,
    },
    {
      id: 'camp_exc_roof',
      title: 'Appel exceptionnel — Étanchéité toiture',
      description: 'Quote-part votée en assemblée générale pour le chantier de la toiture-terrasse.',
      type: 'exceptional',
      amount: 120,
      periodLabel: 'Travaux 2027',
      dueDate: '2027-01-25',
      createdAt: now - 11 * DAY,
    },
  ];

  const payments: TenantPayment[] = [];
  tenants.forEach((tenant, idx) => {
    // December 2026: mostly paid (37/40), 3 overdue
    const decStatus = idx === 11 || idx === 22 || idx === 34 ? 'overdue' : 'paid';
    payments.push({
      id: `pay_${tenant.id}_dec`,
      campaignId: 'camp_monthly_2026_12',
      tenantId: tenant.id,
      amount: 65,
      status: decStatus,
      paidAt: decStatus === 'paid' ? `2026-12-${String(2 + (idx % 8)).padStart(2, '0')}` : undefined,
      note: decStatus === 'paid' ? 'Virement reçu' : 'Relance envoyée le 22 déc.',
    });

    // January 2027: 28 paid, 9 pending, 3 overdue
    const janStatus =
      idx < 28 ? 'paid' : idx === 33 || idx === 37 || idx === 39 ? 'overdue' : 'pending';
    payments.push({
      id: `pay_${tenant.id}_jan`,
      campaignId: 'camp_monthly_2027_01',
      tenantId: tenant.id,
      amount: 65,
      status: janStatus,
      paidAt: janStatus === 'paid' ? `2027-01-${String(1 + (idx % 4)).padStart(2, '0')}` : undefined,
    });

    // Annual 2027: 24 paid, 14 pending, 2 overdue
    const annStatus = idx % 5 === 0 || idx < 20 ? 'paid' : idx === 19 || idx === 29 ? 'overdue' : 'pending';
    payments.push({
      id: `pay_${tenant.id}_ann`,
      campaignId: 'camp_annual_2027',
      tenantId: tenant.id,
      amount: 180,
      status: annStatus,
      paidAt: annStatus === 'paid' ? '2026-12-28' : undefined,
    });

    // Exceptional roof: 22 paid, 15 pending, 3 overdue
    const excStatus = idx < 22 ? 'paid' : idx === 14 || idx === 26 || idx === 38 ? 'overdue' : 'pending';
    payments.push({
      id: `pay_${tenant.id}_exc`,
      campaignId: 'camp_exc_roof',
      tenantId: tenant.id,
      amount: 120,
      status: excStatus,
      paidAt: excStatus === 'paid' ? '2026-12-29' : undefined,
    });
  });

  return { campaigns, payments };
}

function buildPosts(): FeedPost[] {
  const now = Date.now();
  return [
    {
      id: 'post_official_ag',
      authorId: 'admin54',
      category: 'official',
      title: 'Réunion de début d’année & planning des travaux 2027',
      content:
        "Chères voisines, chers voisins,\n\nNous vous remercions pour votre patience pendant la modernisation de l'ascenseur principal, désormais pleinement opérationnel. Les travaux d'étanchéité de la toiture avancent conformément au calendrier prévu.\n\nUne réunion d'information se tiendra le jeudi 14 janvier à 19h00 dans le local commun du rez-de-chaussée (également accessible en appel vidéo de groupe sur Bâtiment 54). À l'ordre du jour : point financier 2027, badges vigik et aménagement de la cour.",
      media: [{ id: 'pm1', type: 'image', url: ASSETS.facade, caption: 'Façade du Bâtiment 54' }],
      pinned: true,
      createdAt: now - 5 * HOUR,
      reactions: {
        like: ['appt01', 'appt02', 'appt03', 'appt06', 'appt08', 'appt10', 'appt13', 'appt17'],
        solidarity: ['appt04', 'appt09', 'appt15'],
        useful: ['appt02', 'appt05', 'appt07', 'appt12', 'appt18', 'appt21', 'appt25'],
        bravo: ['appt01', 'appt11', 'appt16'],
      },
      comments: [
        {
          id: 'c1',
          authorId: 'appt02',
          content: "Merci pour la transparence sur le calendrier ! L'ascenseur est vraiment beaucoup plus silencieux.",
          createdAt: now - 4 * HOUR,
          likes: ['admin54', 'appt01', 'appt03'],
          replies: [
            {
              id: 'c1_r1',
              authorId: 'admin54',
              content: "Merci Thomas ! N'hésitez pas à signaler toute remarque pendant la période de rodage.",
              createdAt: now - 3 * HOUR - 20 * 60000,
              likes: ['appt02'],
              replies: [],
            },
          ],
        },
        {
          id: 'c2',
          authorId: 'appt07',
          content: "Super idée de proposer aussi la réunion en appel vidéo pour ceux qui rentrent tard.",
          createdAt: now - 2 * HOUR,
          likes: ['appt04', 'appt09'],
          replies: [],
        },
      ],
    },
    {
      id: 'post_roof_update',
      authorId: 'admin54',
      category: 'works',
      title: 'Point chantier : étanchéité de la toiture-terrasse',
      content:
        "L'entreprise Delacroix a terminé la préparation du côté sud ce matin. La pose des dalles de protection se poursuit cette semaine entre 8h30 et 16h30. De légers bruits de manutention peuvent être perçus au 5e étage.",
      media: [{ id: 'pm2', type: 'image', url: ASSETS.roof, caption: 'Avancement au 1er janvier — 58 % réalisé' }],
      pinned: false,
      createdAt: now - 16 * HOUR,
      reactions: {
        like: ['appt33', 'appt34', 'appt36'],
        solidarity: ['appt35', 'appt37', 'appt38'],
        useful: ['appt01', 'appt05', 'appt10', 'appt14', 'appt20', 'appt29', 'appt39'],
        bravo: [],
      },
      comments: [
        {
          id: 'c3',
          authorId: 'appt33',
          content: "Au 5e c'est tout à fait supportable, et les ouvriers laissent l'escalier très propre en partant.",
          createdAt: now - 12 * HOUR,
          likes: ['admin54', 'appt34'],
          replies: [],
        },
      ],
    },
    {
      id: 'post_fete_cour',
      authorId: 'appt01',
      category: 'discussion',
      title: 'Galette & café dans la cour dimanche matin',
      content:
        "Bonjour à tous ! Pour bien commencer l'année ensemble, nous proposons un moment convivial dans la cour dimanche à partir de 10h30. Chacun peut apporter une boisson chaude, un gâteau ou une galette à partager. Les enfants sont évidemment les bienvenus !",
      media: [{ id: 'pm3', type: 'image', url: ASSETS.courtyard, caption: 'Notre cour lors du dernier petit-déjeuner entre voisins' }],
      pinned: false,
      createdAt: now - 1 * DAY - 3 * HOUR,
      reactions: {
        like: ['appt02', 'appt03', 'appt04', 'appt05', 'appt08', 'appt12', 'appt17', 'appt21'],
        solidarity: ['appt06', 'appt13'],
        useful: ['appt09'],
        bravo: ['appt03', 'appt07', 'appt10', 'appt19', 'appt23', 'appt27'],
      },
      comments: [
        {
          id: 'c4',
          authorId: 'appt03',
          content: "Présente avec un thermos de café et une galette frangipane maison !",
          createdAt: now - 22 * HOUR,
          likes: ['appt01', 'appt04', 'appt05'],
          replies: [
            {
              id: 'c4_r1',
              authorId: 'appt01',
              content: 'Génial Camille, merci beaucoup !',
              createdAt: now - 21 * HOUR,
              likes: ['appt03'],
              replies: [],
            },
          ],
        },
        {
          id: 'c5',
          authorId: 'appt04',
          content: "J'apporte du thé à la menthe et des clémentines.",
          createdAt: now - 19 * HOUR,
          likes: ['appt01', 'appt02', 'appt03', 'appt08'],
          replies: [],
        },
      ],
    },
    {
      id: 'post_arabic_welcome',
      authorId: 'appt04',
      category: 'discussion',
      title: 'مساعدة لنقل بعض الكراسي إلى الحديقة',
      content:
        'السلام عليكم جميعاً، هل يوجد جار متفرغ يوم الأحد صباحاً الساعة 10:00 للمساعدة في ترتيب الطاولات والكراسي في ساحة العمارة قبل تجمع القهوة؟ شكراً جزيلاً لكم!',
      media: [],
      pinned: false,
      createdAt: now - 2 * DAY,
      reactions: {
        like: ['appt01', 'appt02', 'appt07'],
        solidarity: ['appt03', 'appt10'],
        useful: [],
        bravo: ['appt01'],
      },
      comments: [
        {
          id: 'c_ar_1',
          authorId: 'appt07',
          content: 'وعليكم السلام كريم، سأكون موجودة في المدخل الساعة 10:00 إن شاء الله.',
          createdAt: now - 1 * DAY - 20 * HOUR,
          likes: ['appt04', 'appt01'],
          replies: [],
        },
      ],
    },
    {
      id: 'post_hall_plants',
      authorId: 'appt09',
      category: 'discussion',
      title: 'Nouvelles plantes dans le hall d’entrée',
      content:
        "Un grand merci aux voisins du 1er et 2e étage qui ont aidé à rempoter le ficus et l'olivier hier. Je peux m'occuper de l'arrosage les mardis si quelqu'un veut alterner les vendredis.",
      media: [{ id: 'pm4', type: 'image', url: ASSETS.hall, caption: "Le hall d'entrée ce matin" }],
      pinned: false,
      createdAt: now - 3 * DAY,
      reactions: {
        like: ['appt01', 'appt02', 'appt06', 'appt10', 'appt11', 'appt14'],
        solidarity: ['appt03', 'appt05', 'appt08'],
        useful: ['admin54'],
        bravo: ['appt04', 'appt07', 'appt12', 'appt15', 'appt18'],
      },
      comments: [
        {
          id: 'c6',
          authorId: 'appt06',
          content: 'Je prends volontiers le relais du vendredi ! Le hall est superbe.',
          createdAt: now - 2 * DAY - 18 * HOUR,
          likes: ['appt09', 'admin54'],
          replies: [],
        },
      ],
    },
    {
      id: 'post_parcel',
      authorId: 'appt06',
      category: 'discussion',
      content:
        "Petit rappel amical : un colis volumineux au nom de « Bernard (Appt 14) » a été déposé par le livreur devant mon paillasson au 1er étage. Il est bien au sec chez moi, je suis disponible ce soir dès 18h30.",
      media: [],
      pinned: false,
      createdAt: now - 4 * DAY - 2 * HOUR,
      reactions: {
        like: ['appt14', 'appt01'],
        solidarity: ['appt02', 'appt08', 'appt14'],
        useful: ['appt14'],
        bravo: [],
      },
      comments: [
        {
          id: 'c7',
          authorId: 'appt14',
          content: 'Oh merci Julien ! Je passe sonner vers 19h.',
          createdAt: now - 4 * DAY,
          likes: ['appt06'],
          replies: [],
        },
      ],
    },
  ];
}

function buildConversationsAndMessages(users: UserAccount[]): { conversations: Conversation[]; messages: ChatMessage[] } {
  const now = Date.now();
  const allIds = users.map((u) => u.id);

  const conversations: Conversation[] = [
    {
      id: 'conv_general',
      type: 'general',
      name: 'Bâtiment 54 - Groupe',
      description: 'Canal général des 40 appartements et du syndic.',
      participantIds: allIds,
      createdBy: 'admin54',
      createdAt: now - 60 * DAY,
      lastMessageAt: now - 25 * 60000,
      unreadBy: { appt01: 2, admin54: 1 },
    },
    {
      id: 'conv_jardin',
      type: 'group',
      name: 'Cour & Plantes',
      description: "Entretien des jardinières, arrosage et café de la cour.",
      participantIds: ['admin54', 'appt01', 'appt03', 'appt06', 'appt09', 'appt13'],
      createdBy: 'appt09',
      createdAt: now - 25 * DAY,
      lastMessageAt: now - 3 * HOUR,
      unreadBy: { appt01: 1 },
    },
    {
      id: 'conv_entraide',
      type: 'group',
      name: 'Entraide & Covoiturage',
      description: 'Services entre voisins, prêts d’outils et trajets partagés.',
      participantIds: ['admin54', 'appt01', 'appt02', 'appt04', 'appt07', 'appt10', 'appt14', 'appt18'],
      createdBy: 'appt02',
      createdAt: now - 18 * DAY,
      lastMessageAt: now - 70 * 60000,
      unreadBy: { appt01: 1, admin54: 1 },
    },
    {
      id: 'conv_dm_admin_appt01',
      type: 'direct',
      name: 'Conversation directe',
      participantIds: ['admin54', 'appt01'],
      createdBy: 'appt01',
      createdAt: now - 15 * DAY,
      lastMessageAt: now - 52 * 60000,
      unreadBy: { admin54: 0, appt01: 1 },
    },
    {
      id: 'conv_dm_appt01_appt02',
      type: 'direct',
      name: 'Conversation directe',
      participantIds: ['appt01', 'appt02'],
      createdBy: 'appt02',
      createdAt: now - 8 * DAY,
      lastMessageAt: now - 2 * HOUR,
      unreadBy: { appt01: 0, appt02: 0 },
    },
    {
      id: 'conv_dm_appt01_appt03',
      type: 'direct',
      name: 'Conversation directe',
      participantIds: ['appt01', 'appt03'],
      createdBy: 'appt03',
      createdAt: now - 5 * DAY,
      lastMessageAt: now - 1 * DAY,
      unreadBy: { appt01: 1, appt03: 0 },
    },
    {
      id: 'conv_dm_admin_appt04',
      type: 'direct',
      name: 'Conversation directe',
      participantIds: ['admin54', 'appt04'],
      createdBy: 'appt04',
      createdAt: now - 7 * DAY,
      lastMessageAt: now - 5 * HOUR,
      unreadBy: { admin54: 1 },
    },
  ];

  const messages: ChatMessage[] = [
    // Expired message (> 10 days old) placed intentionally to demonstrate live auto-purge!
    {
      id: 'msg_expired_demo_1',
      conversationId: 'conv_general',
      senderId: 'appt08',
      kind: 'text',
      text: "Ancien message de démonstration datant de 12 jours (doit être purgé automatiquement).",
      timestamp: now - 12 * DAY - 4 * HOUR,
      isDemoExpired: true,
    },
    {
      id: 'msg_g1',
      conversationId: 'conv_general',
      senderId: 'admin54',
      kind: 'text',
      text: "Bonjour à tous ! Le technicien passe vérifier le chauffage collectif demain entre 9h et 11h.",
      timestamp: now - 2 * DAY - 3 * HOUR,
    },
    {
      id: 'msg_g2',
      conversationId: 'conv_general',
      senderId: 'appt02',
      kind: 'text',
      text: "Parfait, merci pour l'information. Faut-il laisser les robinets ouverts au maximum ?",
      timestamp: now - 2 * DAY - 2 * HOUR,
    },
    {
      id: 'msg_g3',
      conversationId: 'conv_general',
      senderId: 'admin54',
      kind: 'text',
      text: 'Oui, idéalement position 5 dans la pièce principale pendant la purge du circuit.',
      timestamp: now - 2 * DAY - 1 * HOUR,
    },
    {
      id: 'msg_g4',
      conversationId: 'conv_general',
      senderId: 'appt03',
      kind: 'text',
      text: "À tout à l'heure pour le café dans la cour dimanche ! J'apporte deux galettes.",
      timestamp: now - 3 * HOUR,
    },
    {
      id: 'msg_g5',
      conversationId: 'conv_general',
      senderId: 'appt04',
      kind: 'text',
      text: "On se retrouve à 10h30 près des oliviers ?",
      timestamp: now - 25 * 60000,
    },
    {
      id: 'msg_g6_ar',
      conversationId: 'conv_general',
      senderId: 'appt07',
      kind: 'text',
      text: 'مساء الخير للجميع، سأحضر الشاي والحلويات يوم الأحد في الساحة. أراكم قريباً!',
      timestamp: now - 14 * 60000,
    },
    // Group Cour & Plantes
    {
      id: 'msg_j1',
      conversationId: 'conv_jardin',
      senderId: 'appt09',
      kind: 'text',
      text: "J'ai arrosé les plantes du hall hier soir, la terre est bien humide pour jusqu'à vendredi.",
      timestamp: now - 1 * DAY - 4 * HOUR,
    },
    {
      id: 'msg_j2',
      conversationId: 'conv_jardin',
      senderId: 'appt06',
      kind: 'text',
      text: 'Super, je m’occupe du passage vendredi matin !',
      timestamp: now - 3 * HOUR,
    },
    // Group Entraide & Covoiturage
    {
      id: 'msg_e1',
      conversationId: 'conv_entraide',
      senderId: 'appt02',
      kind: 'text',
      text: 'Bonjour à tous ! J’ai une perceuse sans fil disponible si quelqu’un a un petit bricolage ce week-end.',
      timestamp: now - 5 * HOUR,
    },
    {
      id: 'msg_e2_ar',
      conversationId: 'conv_entraide',
      senderId: 'appt04',
      kind: 'text',
      text: 'بارك الله فيك توماس! إذا احتاج أحد إلى توصيلة نحو وسط المدينة غداً الساعة 8 صباحاً هناك مكانان شاغران.',
      timestamp: now - 70 * 60000,
    },
    // DM admin - appt01
    {
      id: 'msg_da1',
      conversationId: 'conv_dm_admin_appt01',
      senderId: 'appt01',
      kind: 'text',
      text: 'Bonjour, est-ce que la réservation de la cour est confirmée pour dimanche matin ?',
      timestamp: now - 2 * HOUR,
    },
    {
      id: 'msg_da2',
      conversationId: 'conv_dm_admin_appt01',
      senderId: 'admin54',
      kind: 'text',
      text: 'Oui Nadia, tout est confirmé. Je laisse les clés du local pour les tables pliantes dès samedi.',
      timestamp: now - 52 * 60000,
    },
    // DM appt01 - appt02
    {
      id: 'msg_d12_1',
      conversationId: 'conv_dm_appt01_appt02',
      senderId: 'appt02',
      kind: 'text',
      text: 'Salut Nadia, tu as besoin d’un coup de main pour descendre la table dimanche ?',
      timestamp: now - 4 * HOUR,
    },
    {
      id: 'msg_d12_2',
      conversationId: 'conv_dm_appt01_appt02',
      senderId: 'appt01',
      kind: 'text',
      text: 'Avec grand plaisir Thomas, vers 10h dans le hall si ça te va !',
      timestamp: now - 2 * HOUR,
    },
    // DM appt01 - appt03
    {
      id: 'msg_d13_1',
      conversationId: 'conv_dm_appt01_appt03',
      senderId: 'appt03',
      kind: 'text',
      text: 'Coucou ! Je t’envoie une photo de la cour pour voir la disposition des bancs.',
      timestamp: now - 1 * DAY - 10 * 60000,
    },
    {
      id: 'msg_d13_2',
      conversationId: 'conv_dm_appt01_appt03',
      senderId: 'appt03',
      kind: 'image',
      mediaUrl: ASSETS.courtyard,
      text: 'On tient facilement à 20 autour de la grande table.',
      timestamp: now - 1 * DAY,
    },
    // DM admin - appt04
    {
      id: 'msg_da4_1',
      conversationId: 'conv_dm_admin_appt04',
      senderId: 'appt04',
      kind: 'text',
      text: 'Bonjour, mon virement pour les charges de janvier vient de partir. Bonne journée !',
      timestamp: now - 5 * HOUR,
    },
  ];

  return { conversations, messages };
}

function buildNotifications(): NotificationItem[] {
  const now = Date.now();
  return [
    {
      id: 'notif_1',
      userId: 'all',
      title: 'Nouvelle annonce officielle',
      body: "Réunion de début d'année et planning des travaux 2027 fixé au 14 janvier.",
      category: 'official',
      createdAt: now - 5 * HOUR,
      readBy: [],
      targetView: 'feed',
      targetId: 'post_official_ag',
    },
    {
      id: 'notif_2',
      userId: 'all',
      title: 'Mise à jour travaux',
      body: "Étanchéité de la toiture-terrasse : 58 % d'avancement.",
      category: 'works',
      createdAt: now - 16 * HOUR,
      readBy: [],
      targetView: 'works',
      targetId: 'work_roof',
    },
    {
      id: 'notif_3',
      userId: 'all',
      title: 'Nouvel appel de cotisation',
      body: 'Charges courantes de janvier 2027 (65 €) — échéance le 10 janvier.',
      category: 'payment',
      createdAt: now - 2 * DAY,
      readBy: ['admin54'],
      targetView: 'dues',
    },
    {
      id: 'notif_4',
      userId: 'appt01',
      title: 'Nouveau commentaire',
      body: 'Camille Moreau (Appt 03) a commenté votre publication sur le café de la cour.',
      category: 'social',
      createdAt: now - 22 * HOUR,
      readBy: [],
      targetView: 'feed',
      targetId: 'post_fete_cour',
    },
    {
      id: 'notif_5',
      userId: 'admin54',
      title: 'Paiement signalé',
      body: 'Karim Haddad (Appt 04) a envoyé un message concernant son virement de janvier.',
      category: 'message',
      createdAt: now - 5 * HOUR,
      readBy: [],
      targetView: 'messages',
      targetId: 'conv_dm_admin_appt04',
    },
  ];
}

export function createSeedDatabase(): AppDatabase {
  const users = buildUsers();
  const tenants = users.filter((u) => u.role === 'tenant');
  const { campaigns, payments } = buildCampaignsAndPayments(tenants);
  const { conversations, messages } = buildConversationsAndMessages(users);

  return {
    version: 1,
    users,
    posts: buildPosts(),
    works: buildWorks(),
    campaigns,
    payments,
    conversations,
    messages,
    notifications: buildNotifications(),
    purgeSummary: {
      lastRunAt: Date.now(),
      totalPurged: 0,
      lastBatchCount: 0,
    },
  };
}
