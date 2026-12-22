import { createRouter, createWebHistory } from 'vue-router'
import AuthView from '../views/AuthView.vue'
import CalendarView from '../views/CalendarView.vue'
import CourseDetailView from '../views/CourseDetailView.vue'
import CoursesView from '../views/CoursesView.vue'
import HomeView from '../views/HomeView.vue'
import IntegrationsView from '../views/IntegrationsView.vue'
import ProfileView from '../views/ProfileView.vue'
import TaskDetailView from '../views/TaskDetailView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/tasks/new',
      name: 'task-new',
      component: HomeView,
    },
    {
      path: '/tasks/:id',
      name: 'task-detail',
      component: TaskDetailView,
    },
    {
      path: '/courses',
      name: 'courses',
      component: CoursesView,
    },
    {
      path: '/courses/:id',
      name: 'course-detail',
      component: CourseDetailView,
    },
    {
      path: '/calendar',
      name: 'calendar',
      component: CalendarView,
    },
    {
      path: '/integrations',
      name: 'integrations',
      component: IntegrationsView,
    },
    {
      path: '/profile',
      name: 'profile',
      component: ProfileView,
    },
    {
      path: '/login',
      name: 'login',
      component: AuthView,
      meta: { hideShell: true },
    },
    {
      path: '/register',
      name: 'register',
      component: AuthView,
      meta: { hideShell: true },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: AuthView,
      meta: { hideShell: true },
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: AuthView,
      meta: { hideShell: true },
    },
  ],
  /** Selalu gulir halaman ke paling atas setiap kali berpindah route. */
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
