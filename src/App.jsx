import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import { GuestOnly, RequireRole } from './auth/RequireRole.jsx'
import { AccountSettings } from './screens/AccountSettings.jsx'
import { CoordinatorSignIn } from './screens/CoordinatorSignIn.jsx'
import { CoordinatorSignUp } from './screens/CoordinatorSignUp.jsx'
import { CoordinatorTimetable } from './screens/CoordinatorTimetable.jsx'
import { OrganisationHome } from './screens/OrganisationHome.jsx'
import { RootRedirect } from './screens/RootRedirect.jsx'
import { VolunteerProfile } from './screens/VolunteerProfile.jsx'
import { VolunteerTimetable } from './screens/VolunteerTimetable.jsx'
import { VolunteerSignIn } from './screens/VolunteerSignIn.jsx'
import { VolunteerSignUp } from './screens/VolunteerSignUp.jsx'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route
        path="/volunteer/sign-in"
        element={
          <GuestOnly>
            <VolunteerSignIn />
          </GuestOnly>
        }
      />
      <Route
        path="/coordinator/sign-in"
        element={
          <GuestOnly>
            <CoordinatorSignIn />
          </GuestOnly>
        }
      />
      <Route
        path="/volunteer/sign-up"
        element={
          <GuestOnly>
            <VolunteerSignUp />
          </GuestOnly>
        }
      />
      <Route
        path="/coordinator/sign-up"
        element={
          <GuestOnly>
            <CoordinatorSignUp />
          </GuestOnly>
        }
      />
      <Route
        path="/volunteer/profile"
        element={
          <RequireRole role="volunteer">
            <VolunteerProfile />
          </RequireRole>
        }
      />
      <Route
        path="/volunteer/timetable"
        element={
          <RequireRole role="volunteer">
            <VolunteerTimetable />
          </RequireRole>
        }
      />
      <Route
        path="/volunteer/account-settings"
        element={
          <RequireRole role="volunteer">
            <AccountSettings role="volunteer" />
          </RequireRole>
        }
      />
      <Route
        path="/organisation"
        element={
          <RequireRole role="coordinator">
            <OrganisationHome />
          </RequireRole>
        }
      />
      <Route
        path="/organisation/timetable"
        element={
          <RequireRole role="coordinator">
            <CoordinatorTimetable />
          </RequireRole>
        }
      />
      <Route
        path="/organisation/account-settings"
        element={
          <RequireRole role="coordinator">
            <AccountSettings role="coordinator" />
          </RequireRole>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
