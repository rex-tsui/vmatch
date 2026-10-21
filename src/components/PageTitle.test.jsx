import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AppHeader } from './AppHeader.jsx'
import { PageTitle, PageTitleProvider } from './PageTitle.jsx'

function installObservers() {
  let onIntersect = () => {}
  class IntersectionObserverMock {
    constructor(callback) {
      onIntersect = callback
    }
    observe() {
      onIntersect([{ isIntersecting: true }])
    }
    disconnect() {}
  }
  class ResizeObserverMock {
    observe() {}
    disconnect() {}
  }
  viStub(IntersectionObserverMock, ResizeObserverMock)
  return {
    passTitle() {
      act(() => {
        onIntersect([{ isIntersecting: false }])
      })
    },
    showTitle() {
      act(() => {
        onIntersect([{ isIntersecting: true }])
      })
    },
  }
}

function viStub(IntersectionObserverMock, ResizeObserverMock) {
  globalThis.IntersectionObserver = IntersectionObserverMock
  globalThis.ResizeObserver = ResizeObserverMock
}

function renderTitle(title) {
  return render(
    <PageTitleProvider>
      <AppHeader trailing={<span>Volunteer</span>} />
      <PageTitle>{title}</PageTitle>
    </PageTitleProvider>,
  )
}

afterEach(() => {
  cleanup()
  delete globalThis.IntersectionObserver
  delete globalThis.ResizeObserver
})

describe('page title in the header', () => {
  it('shows the page title beside the icon after the title scrolls past', () => {
    const observer = installObservers()
    renderTitle('My profile')
    expect(screen.getByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(document.querySelector('[data-header-title]')).toBeNull()
    observer.passTitle()
    expect(document.querySelector('[data-header-title]')).toHaveTextContent('My profile')
    observer.showTitle()
    expect(document.querySelector('[data-header-title]')).toBeNull()
  })

  it('keeps the brand name on sign-in and does not pin a page title there', () => {
    render(<AppHeader showBrand />)
    expect(screen.getByText('Vmatch')).toBeInTheDocument()
    expect(document.querySelector('[data-header-title]')).toBeNull()
  })
})
