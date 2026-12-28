// Copyright © 2026 Kroegentocht. PolyForm Noncommercial License 1.0.0 (see LICENSE).

import { createGame, reduce } from '@sipster/kingsen/engine/reducer'
import { DEFAULT_RULES, type Command, type GameState } from '@sipster/kingsen/engine/types'
import type { KingsenState, Rank } from '../types'
import { afterTurn, randomTarget, type Adapter, type BaseSips } from './types'

const TASK_SIPS = 2
const WATERFALL_SIPS = 1
/** Meer dan dit schenk je niet in één keer: los mag je tot 50. */
export const MAX_POUR = 5
/** Schenkt wie te laat is. */
const AUTO_POUR = 2

const YOU: Rank = 2
const ME: Rank = 3
const MATE: Rank = 8
const KING: Rank = 13
const ACE: Rank = 14
/** Vrouwen, mannen, hemel, rijmen, categorie: de tafel wijst de verliezers aan. */
const TABLE_TASKS: Rank[] = [4, 6, 7, 9, 10]

export type KingsenTask = 'target' | 'mate' | 'table' | 'drink'

export function taskKind(rank: Rank): KingsenTask {
  if (rank === YOU) return 'target'
  if (rank === MATE) return 'mate'
  return TABLE_TASKS.includes(rank) ? 'table' : 'drink'
}

/** Wat de kaart kost als je hem zelf afhandelt; boer en vrouw kosten niets. */
function drinkers(state: KingsenState, playerId: string): BaseSips[] {
  const { rank } = state.task!
  if (rank === ME) return [{ playerId, amount: TASK_SIPS, byId: null }]
  if (rank === ACE) {
    return state.game.players.map((p) => ({ playerId: p.id, amount: WATERFALL_SIPS, byId: playerId }))
  }
  if (rank === KING && state.game.cup > 0) return [{ playerId, amount: state.game.cup, byId: null }]
  return []
}

export const kingsen: Adapter<KingsenState> = {
  create(players, rng) {
    let game = createGame(players[0], DEFAULT_RULES)
    for (const profile of players.slice(1)) game = reduce(game, { t: 'ADD_PLAYER', profile }, rng).state
    return { game: reduce(game, { t: 'START_GAME' }, rng).state, task: null, mate: null }
  },

  beginVisit(state, order, rng) {
    if (state.game.phase !== 'ended') return { state, remaining: order }
    // Vierde koning of lege stapel: nieuw potje, dus ook geen oude regels en maatjes meer.
    const game = reduce({ ...state.game, phase: 'lobby' }, { t: 'START_GAME' }, rng).state
    return { state: { game, task: null, mate: null }, remaining: order }
  },

  actor: (state, remaining) =>
    state.task?.playerId ?? state.game.pending?.playerId ?? remaining[0] ?? null,

  play(state, remaining, playerId, move, rng) {
    const { game, task } = state
    const done = (next: Partial<KingsenState>, sips: BaseSips[] = []) => ({
      state: { ...state, task: null, ...next },
      remaining,
      anim: null,
      facts: [],
      sips,
    })
    const isOther = (id: string) => id !== playerId && game.players.some((p) => p.id === id)

    if (task) {
      switch (taskKind(task.rank)) {
        case 'target':
          if (move.t !== 'GIVE' || !isOther(move.targetId)) return 'INVALID_MOVE'
          return done({}, [{ playerId: move.targetId, amount: TASK_SIPS, byId: playerId }])
        case 'mate':
          if (move.t !== 'GIVE' || !isOther(move.targetId)) return 'INVALID_MOVE'
          return done({ mate: { mateId: move.targetId, withId: playerId } })
        case 'table': {
          if (move.t !== 'LOSERS') return 'INVALID_MOVE'
          const ids = new Set(move.ids)
          const losers = game.players.filter((p) => ids.has(p.id))
          if (losers.length !== move.ids.length) return 'INVALID_MOVE'
          return done({}, losers.map((p) => ({ playerId: p.id, amount: TASK_SIPS, byId: null })))
        }
        case 'drink':
          return move.t === 'DRINK' ? done({}, drinkers(state, playerId)) : 'INVALID_MOVE'
      }
    }

    if (game.pending) {
      let command: Command | null = null
      if (game.pending.kind === 'cup') {
        if (move.t === 'FILL' && move.amount <= MAX_POUR) command = { t: 'ADD_TO_CUP', playerId, amount: move.amount }
      } else if (move.t === 'RULE') {
        command = move.text.trim() ? { t: 'SET_RULE', playerId, text: move.text } : { t: 'FORFEIT_TURN' }
      }
      const result = command && reduce(game, command, rng)
      return !result || result.error ? 'INVALID_MOVE' : done({ game: result.state })
    }

    if (move.t !== 'FLIP') return 'INVALID_MOVE'
    const result = reduce({ ...game, turn: { playerId } }, { t: 'FLIP_CARD', playerId }, rng)
    const flipped = result.events.find((e) => e.t === 'CARD_FLIPPED')
    if (result.error || !flipped) return 'INVALID_MOVE'
    const { card } = flipped
    const ended = result.state.phase === 'ended'
    return {
      state: {
        ...state,
        game: result.state,
        // Koning 1 tot 3 en een nieuwe regel handelt Kingsen zelf af.
        task: result.state.pending ? null : { rank: card.rank, playerId },
      },
      remaining: ended ? [] : afterTurn(remaining, playerId, game.players),
      anim: { kind: 'card', card, seed: flipped.animSeed },
      facts: [{ t: 'card', card, byId: playerId }],
      sips: [],
    }
  },

  autoMove(state, playerId, rng) {
    const { task, game } = state
    if (task) {
      switch (taskKind(task.rank)) {
        case 'target':
        case 'mate':
          return { t: 'GIVE', targetId: randomTarget(game.players, playerId, rng) }
        case 'table':
          return { t: 'LOSERS', ids: [] }
        case 'drink':
          return { t: 'DRINK' }
      }
    }
    if (game.pending) return game.pending.kind === 'cup' ? { t: 'FILL', amount: AUTO_POUR } : { t: 'RULE', text: '' }
    return { t: 'FLIP' }
  },

  untimed: ({ task, game }) =>
    (task !== null && taskKind(task.rank) === 'table') || game.pending?.kind === 'rule',

  setConnected: (state, playerId, connected, rng) => ({
    ...state,
    game: reduce(state.game, { t: 'SET_CONNECTED', playerId, connected }, rng).state,
  }),

  hide: (state) => ({ ...state, game: { ...state.game, deck: [] } satisfies GameState }),
}
