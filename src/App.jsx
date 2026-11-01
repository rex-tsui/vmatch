import { useLayoutEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext.jsx'
import { GuestOnly, RequireRole } from './auth/RequireRole.jsx'
import { CoordinatorShell, VolunteerShell } from './components/RoleShell.jsx'
import { AccountSettings } from './screens/AccountSettings.jsx'
import { ActivityDetail } from './screens/ActivityDetail.jsx'
import { CoordinatorActivities } from './screens/CoordinatorActivities.jsx'
import { CreateActivity } from './screens/CreateActivity.jsx'
import { CoordinatorTimetable } from './screens/CoordinatorTimetable.jsx'
import { EditOrganisation } from './screens/EditOrganisation.jsx'
import { EditProfile } from './screens/EditProfile.jsx'
import { OrganisationHome } from './screens/OrganisationHome.jsx'
import { RootRedirect } from './screens/RootRedirect.jsx'
import { Applicant } from './screens/Applicant.jsx'
import { VolunteerActivities } from './screens/VolunteerActivities.jsx'
import { VolunteerActivity } from './screens/VolunteerActivity.jsx'
import { VolunteerProfile } from './screens/VolunteerProfile.jsx'
import { FeedbackFlow, VolunteerFeedback } from './screens/VolunteerFeedback.jsx'
import { FeedbackReview } from './screens/FeedbackReview.jsx'
import { CoordinatorFeedback } from './screens/CoordinatorFeedback.jsx'
import { VolunteerTimetable } from './screens/VolunteerTimetable.jsx'
import { AuthLayout } from './screens/auth/AuthLayout.jsx'
import { SignInPage } from './screens/auth/SignInPage.jsx'
import { SignUpPage } from './screens/auth/SignUpPage.jsx'

function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const main = document.querySelector('main')
    if (main) main.scrollTop = 0
  }, [pathname])
  return null
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/volunteer/sign-in" element={<Navigate to="/sign-in" replace />} />
      <Route path="/coordinator/sign-in" element={<Navigate to="/sign-in" replace />} />
      <Route element={<GuestOnly><AuthLayout /></GuestOnly>}>
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/volunteer/sign-up" element={<SignUpPage role="volunteer" />} />
        <Route path="/coordinator/sign-up" element={<SignUpPage role="coordinator" />} />
      </Route>
      <Route
        element={
          <RequireRole role="volunteer">
            <VolunteerShell />
          </RequireRole>
        }
      >
        <Route path="/volunteer/activities" element={<VolunteerActivities />} />
        <Route path="/volunteer/activities/:activityId" element={<VolunteerActivity />} />
        <Route path="/volunteer/activities/:activityId/feedback" element={<FeedbackFlow />}>
          <Route index element={<VolunteerFeedback />} />
          <Route path="review" element={<FeedbackReview />} />
        </Route>
        <Route path="/volunteer/profile" element={<VolunteerProfile />} />
        <Route path="/volunteer/profile/edit" element={<EditProfile />} />
        <Route path="/volunteer/timetable" element={<VolunteerTimetable />} />
      </Route>
      <Route
        path="/volunteer/account-settings"
        element={
          <RequireRole role="volunteer">
            <AccountSettings role="volunteer" />
          </RequireRole>
        }
      />
      <Route
        element={
          <RequireRole role="coordinator">
            <CoordinatorShell />
          </RequireRole>
        }
      >
        <Route path="/organisation" element={<OrganisationHome />} />
        <Route path="/organisation/edit" element={<EditOrganisation />} />
        <Route path="/organisation/activities" element={<CoordinatorActivities />} />
        <Route path="/organisation/feedback" element={<CoordinatorFeedback />} />
        <Route path="/organisation/activities/new" element={<CreateActivity />} />
        <Route path="/organisation/activities/:activityId" element={<ActivityDetail />} />
        <Route
          path="/organisation/activities/:activityId/applicants/:profileId"
          element={<Applicant />}
        />
        <Route path="/organisation/timetable" element={<CoordinatorTimetable />} />
      </Route>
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
    </>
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
