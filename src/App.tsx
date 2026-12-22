import { Route, Routes } from 'react-router'
import SaveEditor from '@/pages/SaveEditor'

export default function App() {
  return (
    <Routes>
      <Route index element={<SaveEditor />} />
    </Routes>
  )
}
