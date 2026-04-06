# WOS Frontend

Warehouse Optimization System - Frontend Dashboard

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Real-time**: Socket.io Client
- **Charts**: Recharts
- **HTTP Client**: Axios
- **Icons**: Lucide React

## Project Structure

```
frontend/
├── app/                      # Next.js App Router
│   ├── page.tsx             # Dashboard page
│   ├── orders/              # Orders management
│   ├── workers/             # Workers management
│   ├── tasks/               # Tasks management
│   └── layout.tsx           # Root layout
├── components/
│   ├── dashboard/           # Dashboard-specific components
│   ├── layout/              # Header, Sidebar
│   └── ui/                  # Reusable UI components
├── lib/
│   ├── api.ts               # API client with axios
│   ├── socket.ts            # Socket.io client
│   ├── store.ts             # Zustand global store
│   └── utils.ts             # Utility functions
├── hooks/
│   └── use-dashboard-data.ts # Custom hook for data fetching
└── types/
    └── index.ts             # TypeScript type definitions
```

## Getting Started

### Prerequisites

- Node.js 18+ (Note: Next.js 15 recommends 20.9+)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.local.example .env.local
```

Edit `.env.local` and configure:
```
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_SOCKET_URL=http://localhost:3000
```

### Development

Run the development server:
```bash
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

### Build

Build for production:
```bash
npm run build
```

Start production server:
```bash
npm start
```

## Features

### Dashboard
- Real-time statistics
- Live worker status
- Zone map visualization
- Throughput charts
- Pending tasks list
- Optimization controls

### Orders Management
- List all orders with search
- Filter by status
- View order details
- Priority scoring display

### Workers Management
- Worker cards with status
- Efficiency tracking
- Skills display
- Location tracking

### Tasks Management
- Task cards with details
- Pick lists display
- Duration estimates
- Worker assignments

## Real-time Updates

The frontend connects to the backend via WebSocket for real-time updates:

- `task_assigned`: New task assigned to worker
- `order_updated`: Order status changed
- `worker_heartbeat`: Worker location/activity updates

## API Integration

The frontend communicates with the backend REST API:

- Authentication (JWT)
- Orders CRUD
- Workers CRUD
- Tasks management
- Optimization engine
- Analytics

## State Management

Global state is managed using Zustand:

- Auth state (isAuthenticated, tenantId)
- Dashboard stats
- Orders, Workers, Tasks lists

Server state is cached using TanStack Query with automatic refetching.

## Styling

The UI uses Tailwind CSS with custom components:

- Consistent color scheme
- Responsive design
- Accessible components
- Dark mode support (future)

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge

## Performance

- Code splitting by route
- Image optimization
- Lazy loading components
- Optimistic updates
- Request deduplication
