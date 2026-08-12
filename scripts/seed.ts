/**
 * Seed — dados de exemplo para o modo demo.
 * Cria usuários, equipe, atletas, treinos, jogos, estatísticas
 * e notificações.
 *
 * Execute: bun run seed
 */
import { db } from '../src/lib/db'
import { scryptSync, randomBytes } from 'crypto'

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

const positions = [
  'Goleiro',
  'Zagueiro',
  'Lateral',
  'Volante',
  'Meia',
  'Atacante',
  'Ponta',
]

async function main() {
  console.log('🌱 Iniciando seed...')

  await db.notification.deleteMany()
  await db.playerStatistic.deleteMany()
  await db.trainingAttendance.deleteMany()
  await db.training.deleteMany()
  await db.match.deleteMany()
  await db.athlete.deleteMany()
  await db.teamMember.deleteMany()
  await db.team.deleteMany()
  await db.profile.deleteMany()

  // ---------- Usuários ----------
  const admin = await db.profile.create({
    data: {
      name: 'Carlos Administrador',
      email: 'admin@clube.com',
      role: 'admin',
      password: hashPassword('123456'),
    },
  })
  const coach = await db.profile.create({
    data: {
      name: 'Treinador Teodoro',
      email: 'tecnico@clube.com',
      role: 'coach',
      password: hashPassword('123456'),
    },
  })

  const athleteNames = [
    'Arthur Silva',
    'Bruno Costa',
    'Caio Mendes',
    'Diego Alves',
    'Eduardo Lima',
    'Felipe Souza',
    'Gabriel Rocha',
    'Heitor Nunes',
    'Igor Martins',
    'João Pedro',
    'Kaio Fernandes',
    'Lucas Oliveira',
    'Marcelo Dias',
    'Natanael Cruz',
    'Otávio Pinto',
  ]

  const athletes = [] as string[]
  for (let i = 0; i < athleteNames.length; i++) {
    const p = await db.profile.create({
      data: {
        name: athleteNames[i],
        email: `atleta${i + 1}@clube.com`,
        role: 'athlete',
        password: hashPassword('123456'),
      },
    })
    athletes.push(p.id)
  }

  // ---------- Equipe ----------
  const team = await db.team.create({
    data: {
      name: 'Clube Atlético Estrela',
      sport: 'Futebol',
      description:
        'Equipe principal do Clube Atlético Estrela. Fundada em 1985.',
      ownerId: admin.id,
    },
  })

  // ---------- Team members ----------
  await db.teamMember.createMany({
    data: [
      { teamId: team.id, profileId: admin.id, role: 'admin' },
      { teamId: team.id, profileId: coach.id, role: 'coach' },
      ...athletes.map((id) => ({ teamId: team.id, profileId: id, role: 'athlete' as const })),
    ],
  })

  // ---------- Athletes ----------
  const athleteRecords = [] as { id: string; profileId: string }[]
  for (let i = 0; i < athletes.length; i++) {
    const a = await db.athlete.create({
      data: {
        profileId: athletes[i],
        teamId: team.id,
        position: positions[i % positions.length],
        jerseyNumber: i + 1,
        birthDate: new Date(1995 + (i % 10), i % 12, (i % 27) + 1),
        height: 1.7 + (i % 5) * 0.04,
        weight: 65 + (i % 15),
      },
    })
    athleteRecords.push({ id: a.id, profileId: athletes[i] })
  }

  // ---------- Treinos ----------
  const now = new Date()
  const trainings = [] as { id: string; date: Date }[]
  const trainingTitles = [
    'Treino tático',
    'Finalizações',
    'Físico',
    'Posse de bola',
    'Bola parada',
    'Coletivo',
  ]
  for (let i = 0; i < 8; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() + (i - 2))
    const t = await db.training.create({
      data: {
        teamId: team.id,
        title: trainingTitles[i % trainingTitles.length],
        description: 'Foco em transição ofensiva e finalização.',
        date: d,
        startTime: '18:00',
        endTime: '19:30',
        location: 'CT Estrela — Campo 1',
        createdBy: coach.id,
      },
    })
    trainings.push({ id: t.id, date: d })
  }

  // ---------- Presença (treinos passados) ----------
  for (const tr of trainings) {
    if (tr.date < now) {
      for (const a of athleteRecords) {
        const status =
          Math.random() > 0.2
            ? 'present'
            : Math.random() > 0.5
            ? 'absent'
            : 'justified'
        await db.trainingAttendance.create({
          data: { trainingId: tr.id, athleteId: a.id, status },
        })
      }
    }
  }

  // ---------- Jogos ----------
  const opponents = [
    'Rivais FC',
    'União Esporte',
    'Atlético Norte',
    'Sport Sul',
    'Brilhante EC',
    'Leões da Serra',
  ]
  const matches = [] as { id: string; date: Date }[]
  for (let i = 0; i < 8; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() + (i - 4) * 5)
    const past = d < now
    const teamScore = past ? Math.floor(Math.random() * 4) : 0
    const oppScore = past ? Math.floor(Math.random() * 3) : 0
    const m = await db.match.create({
      data: {
        teamId: team.id,
        opponent: opponents[i % opponents.length],
        date: d,
        time: '16:00',
        location: i % 2 === 0 ? 'Estádio Central' : 'Fora de casa',
        competition: 'Campeonato Regional',
        status: past ? 'finished' : 'scheduled',
        teamScore,
        opponentScore: oppScore,
        createdBy: coach.id,
      },
    })
    matches.push({ id: m.id, date: d })
  }

  // ---------- Estatísticas (jogos finalizados) ----------
  for (const m of matches) {
    if (m.date < now) {
      for (const a of athleteRecords) {
        await db.playerStatistic.create({
          data: {
            matchId: m.id,
            athleteId: a.id,
            minutesPlayed: 30 + Math.floor(Math.random() * 60),
            goals: Math.random() > 0.8 ? Math.floor(Math.random() * 2) + 1 : 0,
            assists: Math.random() > 0.75 ? 1 : 0,
            yellowCards: Math.random() > 0.85 ? 1 : 0,
            redCards: Math.random() > 0.97 ? 1 : 0,
          },
        })
      }
    }
  }

  // ---------- Notificações ----------
  const notifs = [
    {
      profileId: coach.id,
      title: 'Treino confirmado',
      message: 'O treino de hoje acontece às 18:00 no CT Estrela.',
      type: 'training',
    },
    {
      profileId: coach.id,
      title: 'Próximo jogo',
      message: 'Jogo contra Rivais FC neste sábado.',
      type: 'match',
    },
    {
      profileId: admin.id,
      title: 'Novo atleta cadastrado',
      message: 'Otávio Pinto foi adicionado ao elenco.',
      type: 'success',
    },
  ] as const
  for (const n of notifs) {
    await db.notification.create({ data: { ...n } })
  }
  for (const a of athletes) {
    await db.notification.create({
      data: {
        profileId: a,
        title: 'Bem-vindo à equipe!',
        message: 'Confira a agenda de treinos na plataforma.',
        type: 'info',
      },
    })
  }

  console.log('✅ Seed concluído!')
  console.log('   Admin:    admin@clube.com / 123456')
  console.log('   Técnico:  tecnico@clube.com / 123456')
  console.log('   Atleta:   atleta1@clube.com / 123456')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
