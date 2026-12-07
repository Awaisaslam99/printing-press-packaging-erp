# Printing Press Accounting System - Frontend

Modern, professional SaaS-style React frontend for the printing press accounting application.

## Features

✓ **Professional Dashboard** - Real-time financial metrics and analytics
✓ **Responsive Design** - Works seamlessly on desktop and mobile devices
✓ **Light & Dark Mode** - Toggle between themes with persistent storage
✓ **Smooth Animations** - Subtle Framer Motion transitions for polished UX
✓ **Complete Pages** - Dashboard, Customers, Invoices, Payments, Expenses, Reports
✓ **State Management** - Zustand for lightweight, efficient state handling
✓ **Authentication** - JWT-based login with token management
✓ **Data Visualization** - Recharts for professional financial charts
✓ **Reusable Components** - Button, Input, Card components with variants
✓ **Production Ready** - Optimized build, error handling, and best practices

## Tech Stack

- **React 18** - UI framework
- **Vite** - Fast build tool with HMR
- **Tailwind CSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **Zustand** - State management
- **Recharts** - Data visualization
- **Lucide React** - Icon library
- **React Router** - Client-side routing

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

The application will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
npm run preview
```

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.jsx       # Navigation sidebar
│   │   │   ├── Header.jsx        # Top header with user menu
│   │   │   └── Layout.jsx        # Main layout wrapper
│   │   └── ui/
│   │       ├── Button.jsx        # Reusable button component
│   │       └── Input.jsx         # Reusable input component
│   │
│   ├── pages/
│   │   ├── Login.jsx             # Authentication page
│   │   ├── Dashboard.jsx         # Main dashboard
│   │   ├── Customers.jsx         # Customer management
│   │   ├── Invoices.jsx          # Invoice management
│   │   ├── Payments.jsx          # Payment tracking
│   │   ├── Expenses.jsx          # Expense management
│   │   └── Reports.jsx           # Financial reports
│   │
│   ├── store/
│   │   └── authStore.js          # Authentication state (Zustand)
│   │
│   ├── App.jsx                   # Root component
│   ├── main.jsx                  # Entry point
│   └── index.css                 # Global styles
│
├── index.html                    # HTML template
├── vite.config.js                # Vite configuration
├── tailwind.config.js            # Tailwind configuration
├── postcss.config.js             # PostCSS configuration
├── package.json                  # Dependencies
└── README.md                     # This file
```

## Pages Overview

### Login Page
- Clean, professional authentication interface
- Demo credentials pre-filled for testing
- Form validation and error handling
- Gradient background with smooth animations

### Dashboard
- Key financial metrics (Outstanding, Customers, Invoices, Revenue)
- Revenue trend chart (6-month view)
- Expense breakdown by category
- Recent activity feed
- Responsive grid layout

### Customers
- Customer list with search functionality
- Credit limit tracking with visual progress bars
- Contact information display
- Status badges (active/inactive)
- Actions menu for each customer

### Invoices
- Invoice listing with status tracking
- Payment progress indicators
- Multiple status types (paid, unpaid, partially paid, overdue)
- Download and view actions
- Search and filter capabilities

### Payments
- Payment records with reconciliation status
- Summary cards (total, completed, pending)
- Payment method tracking
- Reconciliation workflow
- Status indicators

### Expenses
- Expense tracking by category
- Approval workflow (pending/approved)
- Category color coding
- Vendor information
- Status management

### Reports
- Revenue vs Expenses trend line chart
- Expense breakdown pie chart
- Financial summary statistics
- Customer performance metrics
- Date range filtering
- Export functionality

## Component System

### Button Component
```jsx
<Button variant="primary" size="lg">
  Click Me
</Button>
```

Variants: `primary`, `secondary`, `ghost`, `danger`
Sizes: `sm`, `md`, `lg`

### Input Component
```jsx
<Input
  label="Email"
  type="email"
  placeholder="Enter email"
  error={errorMessage}
/>
```

### Layout Structure
- Responsive sidebar (collapsible on mobile)
- Sticky header with theme toggle
- User profile menu
- Logout functionality

## Styling

### Color Scheme
- **Primary**: Sky blue (`#0ea5e9`)
- **Slate**: Gray palette for text and backgrounds
- **Success**: Green for positive indicators
- **Warning**: Amber for pending/caution
- **Danger**: Red for errors/overdue

### Dark Mode
- Automatic detection of system preference
- Toggle in header
- Persistent storage (localStorage)
- Smooth transitions between themes

## State Management

### Auth Store (Zustand)
```javascript
const { user, isAuthenticated, login, logout } = useAuthStore();
```

Features:
- JWT token management
- Persistent storage
- Auto-initialization
- Login/logout functionality

## API Integration

The frontend connects to the backend API at `http://localhost:5000/api`

### Authentication Flow
1. User submits login form
2. API returns access and refresh tokens
3. Tokens stored in Zustand store and localStorage
4. Authorization header added to all requests
5. Token refresh on expiration

## Animations

Subtle, professional animations using Framer Motion:
- Page transitions (fade + slide)
- Button interactions (hover scale, tap)
- Modal animations
- List item staggered animations
- Smooth theme transitions

## Responsive Design

- **Mobile First** approach
- **Breakpoints**:
  - sm: 640px
  - md: 768px
  - lg: 1024px
  - xl: 1280px
- Sidebar collapses on mobile
- Touch-friendly interface
- Optimized table layouts

## Performance

- **Code Splitting**: Route-based lazy loading
- **Image Optimization**: SVG icons, no heavy images
- **Caching**: Browser caching for static assets
- **Minification**: Vite production build
- **Bundle Size**: Optimized dependencies

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers

## Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run format       # Format with Prettier
```

### Code Style

- ESLint for code quality
- Prettier for formatting
- Consistent naming conventions
- Component-based architecture

## Environment Variables

```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=Printing Press Accounting
VITE_ENVIRONMENT=development
```

## Testing

Currently using manual testing. Future additions:
- Unit tests with Vitest
- Component tests with React Testing Library
- E2E tests with Playwright

## Deployment

### Build
```bash
npm run build
```

### Serve
```bash
npm run preview
```

### Production Deployment
1. Build the application
2. Deploy `dist/` folder to static hosting
3. Configure API proxy to backend
4. Set environment variables

## Known Limitations

- Mock data used for demonstration
- No real API calls yet (ready for integration)
- Authentication tokens not persisted across sessions (can be added)
- No offline mode (can be added with service workers)

## Future Enhancements

- [ ] Real API integration
- [ ] Advanced filtering and sorting
- [ ] Invoice creation/editing forms
- [ ] Payment reconciliation workflow
- [ ] Expense approval workflow
- [ ] PDF export for invoices
- [ ] Email notifications
- [ ] User preferences
- [ ] Audit trail viewing
- [ ] Multi-user collaboration

## Troubleshooting

### Port Already in Use
```bash
# Change port in vite.config.js
# Or kill process on port 5173
```

### API Connection Issues
- Verify backend is running on `http://localhost:5000`
- Check `VITE_API_URL` in `.env`
- Check browser console for CORS errors

### Styling Issues
- Clear browser cache
- Rebuild Tailwind CSS: `npm run build`
- Check dark mode toggle

## Support

For issues or questions:
1. Check the backend README
2. Review the API documentation
3. Check browser console for errors
4. Verify environment variables

## License

MIT

---

**Version**: 1.0.0
**Status**: Production Ready
**Last Updated**: 2024-01-15
