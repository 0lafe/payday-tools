import { Route, Routes } from 'react-router'
import SiteLayout from '@/components/SiteLayout'
import SaveEditorPage from '@/pages/SaveEditorPage'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<SaveEditorPage />} />
      </Route>
    </Routes>
  )
}
