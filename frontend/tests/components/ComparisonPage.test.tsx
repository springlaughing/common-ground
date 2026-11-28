import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithLocale } from '../support/renderWithLocale'
import { ComparisonPage } from '../../src/pages/ComparisonPage/ComparisonPage'
import type { ComparisonDto } from '../../src/types/api'

const REPORT: ComparisonDto = {
  otherLabel: 'Sam',
  groups: [
    {
      id: 'g1',
      title: 'Group One',
      insights: [
        {
          dimensionId: 'd1', title: 'A clear difference',
          yourStrength: 5, theirStrength: 1, yourText: 'you on d1', theirText: 'them on d1',
          classification: 'difference',
        },
        {
          dimensionId: 'd2', title: 'A shared strength',
          yourStrength: 3, theirStrength: 3, yourText: 'shared text', theirText: 'shared text (them)',
          classification: 'similarity',
        },
      ],
    },
  ],
}

describe('ComparisonPage', () => {
  it('renders differences and similarities under their own headings, differences first', () => {
    renderWithLocale(<ComparisonPage comparison={REPORT} />)

    const headings = screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)
    expect(headings).toEqual(['Where you differ', 'Where you align'])

    expect(screen.getByText('A clear difference')).toBeInTheDocument()
    expect(screen.getByText('A shared strength')).toBeInTheDocument()
  })

  it('names the other person and the viewer, and shows a neutral count (no compatibility score)', () => {
    renderWithLocale(<ComparisonPage comparison={REPORT} />)

    // Per-viewer: the other person is named; "you" is the viewer.
    expect(screen.getAllByText('Sam').length).toBeGreaterThan(0)
    expect(screen.getAllByText('You').length).toBeGreaterThan(0)

    // Neutral per-dimension count, not a score.
    expect(screen.getByText('You align on 1 of 2 shown dimensions.')).toBeInTheDocument()
    expect(screen.queryByText(/score|compatib|%/i)).not.toBeInTheDocument()
  })

  it('renders the report chrome in the active language (German)', () => {
    renderWithLocale(<ComparisonPage comparison={REPORT} />, 'de')

    expect(screen.getByText('Wo ihr euch unterscheidet')).toBeInTheDocument()
    expect(screen.getByText('Wo ihr ähnlich tickt')).toBeInTheDocument()
    expect(screen.getByText('Ihr seid bei 1 von 2 gezeigten Dimensionen ähnlich.')).toBeInTheDocument()
  })

  /** The row (label + dots + text) that a person's accessible strength name belongs to. */
  function rowOf(name: string): HTMLElement {
    const row = screen.getByRole('img', { name }).parentElement
    if (!row) throw new Error(`no row for ${name}`)
    return row
  }

  it('puts each person’s text under their own row', () => {
    const oneSided: ComparisonDto = {
      otherLabel: 'Sam',
      groups: [{
        id: 'g1', title: 'Group',
        insights: [{
          dimensionId: 'd3', title: 'Only theirs',
          yourStrength: null, theirStrength: 4, yourText: null, theirText: 'You like rhythm.',
          classification: 'difference',
        }],
      }],
    }
    renderWithLocale(<ComparisonPage comparison={oneSided} />)

    // Position says whose text it is: the snippet sits inside the owner's row.
    expect(within(rowOf('Sam: 4 of 5')).getByText('You like rhythm.')).toBeInTheDocument()
    expect(within(rowOf('You: didn’t show strongly')).getByText('This didn’t show strongly in your answers.'))
      .toBeInTheDocument()
  })

  it('names each person once per card (no second set of text labels)', () => {
    const onlyMine: ComparisonDto = {
      otherLabel: 'Sam',
      groups: [{
        id: 'g1', title: 'Group',
        insights: [{
          dimensionId: 'd4', title: 'Only mine',
          yourStrength: 3, theirStrength: null, yourText: 'You need clarity.', theirText: null,
          classification: 'difference',
        }],
      }],
    }
    renderWithLocale(<ComparisonPage comparison={onlyMine} />)

    expect(screen.getAllByText('You')).toHaveLength(1)
    expect(screen.getAllByText('Sam')).toHaveLength(1)
    expect(within(rowOf('You: 3 of 5')).getByText('You need clarity.')).toBeInTheDocument()
    expect(within(rowOf('Sam: didn’t show strongly')).getByText('This didn’t show strongly in Sam’s answers.'))
      .toBeInTheDocument()
  })

  it('renders rows and the shared label in German', () => {
    const oneSided: ComparisonDto = {
      otherLabel: 'Sam',
      groups: [{
        id: 'g1', title: 'Gruppe',
        insights: [{
          dimensionId: 'd3', title: 'Nur bei Sam',
          yourStrength: null, theirStrength: 4, yourText: null, theirText: 'Du magst Rhythmus.',
          classification: 'difference',
        }],
      }],
    }
    renderWithLocale(<ComparisonPage comparison={oneSided} />, 'de')

    expect(within(rowOf('Sam: 4 von 5')).getByText('Du magst Rhythmus.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Du: nicht stark ausgeprägt' })).toBeInTheDocument()
  })

  it('labels the shared text "Ihr beide" in German', () => {
    renderWithLocale(<ComparisonPage comparison={REPORT} />, 'de')

    expect(within(screen.getAllByText('Ihr beide')[0].parentElement as HTMLElement).getByText('you on d1'))
      .toBeInTheDocument()
  })

  it('shows one shared text in a "Both of you" row when both people scored', () => {
    renderWithLocale(<ComparisonPage comparison={REPORT} />)

    expect(screen.getByRole('img', { name: 'You: 5 of 5' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Sam: 1 of 5' })).toBeInTheDocument()
    // The shared text sits in its own row, labelled as being about both people.
    expect(within(screen.getAllByText('Both of you')[0].parentElement as HTMLElement).getByText('you on d1'))
      .toBeInTheDocument()
    expect(screen.queryByText('them on d1')).not.toBeInTheDocument()
  })
})
