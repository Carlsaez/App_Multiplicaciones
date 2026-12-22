import { generateChoices, pickDistinctProductFacts, shuffle } from './questions'

export type AdventureKind = 'dragons' | 'garden' | 'pixels'

export const dragonNames = ['Lima', 'Brisa', 'Chispa', 'Mora', 'Coral']
export const flowerNames = ['Aurora', 'Sol', 'Luna', 'Bosque', 'Arcoíris']
export const colors = ['#56cc98', '#6bb5ff', '#ffbc3d', '#a97aea', '#ff778e']

export const drawings = [
  {
    name: 'Gatito',
    rows: ['100000001', '110000011', '151111151', '122222221', '123222321', '122242221', '142333241', '012222210', '001111100'],
  },
  {
    name: 'Cohete',
    rows: ['000040000', '000444000', '004444400', '001222100', '001232100', '041222140', '441111144', '400555004', '000050000'],
  },
  {
    name: 'Mariposa',
    rows: ['010000010', '221000122', '253414352', '223414322', '033111330', '054414450', '551414155', '532010235', '220000022'],
  },
  {
    name: 'Cereza',
    rows: ['000003330', '000333330', '000131000', '001001000', '044401440', '452444524', '422442224', '042402420', '004000400'],
  },
  {
    name: 'Ballena',
    rows: ['003030000', '000300000', '000000000', '022220022', '252222020', '211222220', '225555500', '044444000', '300000033'],
  },
]
export const paints = ['#533c87', '#42a5f5', '#21bf95', '#fc5b83', '#ffc031']

export function adventureQuestions(kind: AdventureKind, table: number | 'mix') {
  return pickDistinctProductFacts(table, 5).map(({ a, b, product: target }) => {
    const choices =
      kind === 'dragons'
        ? shuffle([
            target,
            ...shuffle([target - 1, target + 1, target + a + 1, target - a - 1])
              .filter((x) => x >= 2 && x <= 100)
              .slice(0, 2),
          ])
        : generateChoices(a, b)
    return { a, b, target, choices }
  })
}

export function prizeName(kind: AdventureKind, index: number) {
  return kind === 'dragons' ? dragonNames[index] : kind === 'pixels' ? drawings[index].name : flowerNames[index]
}
