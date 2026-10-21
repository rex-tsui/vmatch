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
  it('fades the page title in beside the icon and fades it out', () => {
    const observer = installObservers()
    renderTitle('My profile')
    expect(screen.getByRole('heading', { name: 'My profile' })).toBeInTheDocument()
    expect(document.querySelector('[data-header-title]')).toBeNull()
    expect(document.querySelector('[data-header-role]')).toHaveTextContent('Volunteer')
    expect(document.querySelector('[data-header-role]')).toHaveClass('opacity-100')
    expect(document.querySelector('[data-header-role]')).not.toHaveClass('starting:opacity-0')
    observer.passTitle()
    const title = document.querySelector('[data-header-title]')
    expect(title).toHaveTextContent('My profile')
    expect(title).toHaveClass('opacity-100', 'starting:opacity-0')
    const hiddenRole = document.querySelector('[data-header-role]')
    expect(hiddenRole).toHaveTextContent('Volunteer')
    expect(hiddenRole).toHaveClass('opacity-0')
    act(() => {
      hiddenRole.dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'opacity', bubbles: true }))
    })
    expect(document.querySelector('[data-header-role]')).toBeNull()
    observer.showTitle()
    const leaving = document.querySelector('[data-header-title]')
    expect(leaving).toHaveTextContent('My profile')
    expect(leaving).toHaveClass('opacity-0')
    expect(document.querySelector('[data-header-role]')).toHaveClass('opacity-100', 'starting:opacity-0')
    act(() => {
      leaving.dispatchEvent(new Event('transitionend', { bubbles: true }))
    })
    expect(document.querySelector('[data-header-title]')).toHaveTextContent('My profile')
    act(() => {
      leaving.dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'opacity', bubbles: true }))
    })
    expect(document.querySelector('[data-header-title]')).toBeNull()
  })

  it('keeps the brand name on sign-in and does not pin a page title there', () => {
    render(<AppHeader showBrand />)
    expect(screen.getByText('Vmatch')).toBeInTheDocument()
    expect(document.querySelector('[data-header-title]')).toBeNull()
  })
})
