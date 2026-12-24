import { Route, Routes } from 'react-router-dom'
import { IndexProvider } from './data/IndexContext'
import { FavoritesProvider } from './data/FavoritesContext'
import Layout from './components/Layout'
import ContinentsPage from './pages/ContinentsPage'
import CountryListPage from './pages/CountryListPage'
import CountryTablePage from './pages/CountryTablePage'
import CountryDetailPage from './pages/CountryDetailPage'
import LandmarkDetailPage from './pages/LandmarkDetailPage'
import StateDetailPage from './pages/StateDetailPage'
import ComparePage from './pages/ComparePage'
import './App.css'

export default function App() {
  return (
    <IndexProvider>
      <FavoritesProvider>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<ContinentsPage />} />
            <Route path="continent/:continentSlug" element={<CountryListPage />} />
            <Route path="continent/:continentSlug/country/:countrySlug" element={<CountryDetailPage />} />
            <Route
              path="continent/:continentSlug/country/:countrySlug/landmark/:landmarkSlug"
              element={<LandmarkDetailPage />}
            />
            <Route
              path="continent/:continentSlug/country/:countrySlug/state/:stateSlug"
              element={<StateDetailPage />}
            />
            <Route path="country-list" element={<CountryTablePage />} />
            <Route path="compare" element={<ComparePage />} />
          </Route>
        </Routes>
      </FavoritesProvider>
    </IndexProvider>
  )
}
