import { useContext } from 'react'
import { PageTitleContext } from './pageTitleContext.js'

export function usePageTitle() {
  return useContext(PageTitleContext)
}
