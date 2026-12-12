# NIYARA OS
## The Business Operating System for Niyara Atelier

Build a complete, functional, production-ready business management web application for Niyara Atelier (https://niyaraatelier.com), a premium handmade botanical jewellery, accessories and floral preservation business operated by two co-founders.

This is an internal business operating system, not a public-facing ecommerce website.

The objective is to manage the entire business from a single interconnected application, eliminating spreadsheets, duplicate data entry and fragmented business records.

## 1. Technical architecture

Use the following technology stack, adapting it where necessary for compatibility:

- React and TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide icons
- Cloudflare Workers
- Cloudflare D1 database
- Cloudflare R2 for photographs, receipts and documents
- Cloudflare Access for authentication
- Recharts for analytics
- Progressive Web App (PWA)
- Zod for data validation
- Vitest and Playwright for testing

Target deployment: `os.niyaraatelier.com`

Requirements:

- Minimise recurring infrastructure costs.
- Target Cloudflare's free-tier allowances wherever practical.
- Responsive desktop, tablet and mobile interfaces.
- Support two founders with individual accounts and shared business data.
- Maintain an audit trail for important business actions.
- Store currency values as integer paise.
- Use INR as the default currency and Asia/Kolkata as the business timezone.
- Support CSV and JSON data exports.
- Provide database migrations, backup and restoration procedures.
- Never expose customer information or financial records publicly.
- Validate authentication and authorisation on the backend.
- Do not modify the existing NIYARA website without explicit approval.

Inspect the repository and existing infrastructure before choosing the final implementation approach.

## 2. Design philosophy

The application should feel like a premium digital atelier, not generic enterprise resource planning software.

Inspect the existing NIYARA website and reuse its brand identity, logo, typography and visual aesthetic where appropriate.

Suggested colour palette:

- Warm ivory: #FAF8F3
- Soft lavender: #D9CBE8
- Sage green: #A8B5A2
- Champagne gold: #C5A46D
- Dusty rose: #E5C6CE
- Dark plum: #403444

Design inspiration:

- Notion's flexibility
- Linear's speed and clarity
- Shopify's order management
- Trello's Kanban boards
- Pinterest's visual inspiration boards
- Splitwise's expense management

Use elegant typography, subtle animations, generous whitespace, restrained botanical accents and intuitive interactions.

Avoid excessive gradients, oversized cards, unnecessary decorative elements and generic SaaS dashboard layouts.

## 3. Application navigation

Organise the application into five primary workspaces.

### OPERATE

- Command Centre
- Orders
- Production Studio
- Shipping
- Tasks
- Calendar

### CREATE

- Product Lab
- Collections
- Botanical Inventory
- Suppliers
- Design Inspiration
- Manufacturing Recipes

### FINANCE

- Financial Overview
- Transactions
- Expenses
- Founder Contributions
- Reimbursements
- Product Costing
- Profit and Loss
- Cash Flow

### GROW

- Customers
- Goals and Milestones
- Marketing Calendar
- Business Analytics
- Strategy and Ideas

### EVENTS

- Upcoming Events
- Booth Planner
- Stock Preparation
- Display Planning
- Point of Sale
- Event Analytics

Also include global search, notifications, settings and a universal quick-add button.

## 4. Command Centre

Create a personalised dashboard for each founder.

Include:

- Today's tasks
- Pending and overdue orders
- Production queue
- Upcoming dispatches
- Monthly revenue and profit
- Outstanding payments
- Low-stock alerts
- Upcoming exhibitions
- Recent transactions
- Goal progress
- Activity feed
- Production capacity
- Monthly business calendar

Allow dashboard widgets to be rearranged, hidden or expanded.

Provide a quick-add menu for creating orders, expenses, products, tasks, inventory purchases and ideas.

## 5. Order management

Support orders from:

- Website
- Instagram
- WhatsApp
- Exhibitions
- Direct customers
- Referrals
- Other marketplaces

Generate unique order IDs, such as `NYR-2026-0001`.

Each order should contain:

- Customer details
- Multiple products and quantities
- Product variants
- Customisation requirements
- Reference photographs
- Order source
- Order date
- Promised dispatch and delivery dates
- Product prices
- Discounts
- Shipping charges
- Payment history
- Outstanding balance
- Assigned founder
- Internal notes
- Production progress
- Tracking details
- Customer feedback

Maintain separate statuses for payment, production and fulfilment.

Support partial payments, cancellations, refunds, replacements and damaged shipments.

Order views:

- Kanban board
- Table
- Calendar
- Individual order timeline

Support filtering, searching, sorting and bulk actions.

## 6. Production Studio

Create a visual production management system.

Every individual order item should have its own production workflow. Multiple items within an order may progress independently.

### Resin jewellery workflow

1. Flower selection
2. Design arrangement
3. Material preparation
4. Initial resin pour
5. Curing
6. Final resin pour
7. Final curing
8. Sanding and polishing
9. Hardware assembly
10. Quality inspection
11. Packaging

### Bookmark workflow

1. Flower selection
2. Composition
3. Lamination
4. Cutting and trimming
5. Quality inspection
6. Packaging

### Event preservation frame workflow

1. Bouquet received
2. Condition assessment
3. Flower preservation
4. Drying
5. Composition design
6. Customer approval
7. Assembly
8. Framing
9. Quality inspection
10. Packaging

Allow fully customisable workflow templates.

Each production stage should support:

- Assigned founder
- Estimated duration
- Actual active working time
- Passive waiting or curing time
- Start and completion dates
- Checklists
- Photographs
- Notes
- Dependencies
- Rework and rejection tracking

Include a batch production feature that allows multiple products to be manufactured together.

Track production bottlenecks, labour requirements and wastage.

## 7. Botanical inventory

Build an inventory system specifically for a handmade floral business.

Categories:

- Fresh flowers
- Drying flowers
- Preserved flowers
- Resin and hardener
- Jewellery findings
- Bezels and moulds
- Pigments and decorative materials
- Packaging supplies
- Equipment
- Display materials
- Work in progress
- Finished products

Support:

- Grams, millilitres, pieces, stems, bunches and custom units
- Purchase batches
- Unit costs
- Supplier details
- Storage locations
- Photographs
- Reorder thresholds
- Wastage and damage
- Stock adjustments
- Stock reservations
- Material consumption
- Flower processing and drying yield
- Inventory valuation

Track inventory using a stock movement ledger rather than manually overwriting quantities.

Distinguish between physical stock, reserved stock and available stock.

Automatically reserve materials for confirmed production orders. Record actual consumption when used and release unused reservations.

Prevent duplicate stock deductions.

## 8. Product Lab

Create a complete product development workspace.

Product lifecycle:

Idea → Prototype → Testing → Costing → Photography → Ready to Launch → Active → Retired

Each product should contain:

- Product name and SKU
- Category and collection
- Description
- Photographs
- Variants
- Design inspiration
- Materials and quantities
- Manufacturing recipe
- Production workflow
- Estimated labour
- Actual historical labour
- Manufacturing cost
- Packaging cost
- Selling price
- Suggested selling price
- Profit margin
- Sales history
- Design versions
- Development notes

Include a visual inspiration board where founders can upload references, sketches and photographs.

Support duplicating an existing product to create new designs.

Create a pricing calculator that accounts for:

- Raw materials
- Wastage
- Packaging
- Founder labour
- Allocated overheads
- Payment processing charges
- Shipping subsidy
- Desired profit margin

Clearly distinguish markup from profit margin.

## 9. Finance

Build a practical financial management system for a small founder-operated business.

### Transactions

Track:

- Customer payments
- Supplier purchases
- Operating expenses
- Equipment purchases
- Refunds
- Shipping expenses
- Founder investments
- Founder reimbursements
- Founder withdrawals
- Internal transfers

Each transaction should support:

- Date
- Amount
- Category
- Payment method
- Paid by
- Associated order, product or event
- Receipt upload
- Notes

### Founder accounts

Maintain separate accounts for both founders.

Track:

- Initial capital contributions
- Subsequent contributions
- Personally paid business expenses
- Pending reimbursements
- Reimbursements completed
- Withdrawals
- Configurable profit-sharing arrangements

Do not assume an ownership or profit-sharing percentage.

### Financial reporting

Include:

- Monthly revenue
- Gross profit
- Net operating profit
- Cash balance
- Outstanding receivables
- Accounts payable
- Expense breakdown
- Product profitability
- Event profitability
- Capital recovery
- Break-even analysis
- Cash flow statement

Clearly distinguish cash flow from profitability.

Inventory purchases should not be counted again as expenses when recognising cost of goods sold. Founder contributions and withdrawals must not be treated as operating revenue or expenses.

Show both actual operating profit and economic profit after accounting for imputed founder labour.

Provide configurable tax settings without assuming the business's GST registration status.

## 10. Booth and exhibition management

Create a dedicated workspace for physical exhibitions and pop-up stalls.

Each event should include:

- Event name
- Organiser
- Venue
- Dates
- Stall dimensions
- Rental cost
- Transport cost
- Estimated footfall
- Sales targets
- Assigned responsibilities
- Event budget
- Documents
- Contact information

### Stock planner

Allow founders to select products and plan quantities.

Display:

- Target quantities
- Existing finished stock
- Reserved stock
- Additional production required
- Materials required
- Estimated manufacturing hours
- Expected revenue
- Expected profit
- Production completion percentage

Stock allocated to an event should not simultaneously be available for another event or customer order.

### Booth layout designer

Build a simple interactive 2D drag-and-drop layout planner.

Support:

- Tables
- Earring displays
- Necklace displays
- Bookmark stands
- Shadowbox frames
- Product trays
- Mirrors
- Signage
- Logo boards
- Packaging stations
- Lighting
- Decorative objects

Allow custom dimensions, rotation and placement.

Support saving multiple layout versions and exporting the layout as an image.

### Event checklist

Track display equipment, packaging, payment QR codes, transport, furniture, signage, stock and other preparations.

### Point of Sale

Create a fast, mobile-friendly billing interface.

Support:

- Product search
- Product photographs
- Quantity selection
- QR or barcode scanning
- Discounts
- Cash and UPI payments
- Optional customer information
- Digital receipts
- Automatic inventory deduction

Record payments only after confirmation. Do not assume that opening a UPI application means payment succeeded.

Support offline booth sales with local storage and reliable, idempotent synchronisation once connectivity returns. Clearly display unsynchronised sales and resolve conflicts without duplicating orders.

### Event analysis

Calculate:

- Total sales
- Total units sold
- Average transaction value
- Bestselling products
- Unsold stock
- Damaged stock
- Total expenses
- Net event profit
- Break-even achievement
- Return on investment

Include an event retrospective for recording observations and lessons.

## 11. Goals and business planning

Build a hierarchical goal-setting system.

Business goals → Quarterly milestones → Monthly targets → Weekly tasks

Support goals related to:

- Revenue
- Profit
- Order volumes
- Product launches
- Exhibitions
- Website traffic
- Customer acquisition
- Repeat purchases
- Production efficiency
- Inventory management

Include a configurable ₹10 lakh profit goal as an optional planning target.

Automatically calculate progress from relevant business records.

Create a scenario simulator that estimates:

- Sales required to achieve a target
- Required monthly revenue
- Required production capacity
- Impact of price changes
- Impact of material cost increases
- Exhibition profitability
- Different product sales mixes

All assumptions must be editable and clearly displayed.

## 12. Customer CRM

Maintain customer profiles with:

- Name and contact details
- Delivery addresses
- Order history
- Lifetime spending
- Preferences
- Customisation history
- Feedback
- Communication notes
- Repeat purchase history
- Marketing consent

Support customer segmentation and follow-up reminders.

Do not automatically send promotional messages without consent.

## 13. Marketing Studio

Create a content management and planning workspace.

Include:

- Instagram
- Pinterest
- Website
- WhatsApp
- Product launches
- Festival campaigns
- Photography sessions
- Exhibition announcements

Content workflow:

Idea → Draft → Ready → Scheduled → Published → Reviewed

Support captions, hashtags, photographs, scripts, reference links and performance metrics.

Track organic marketing and associated enquiries and sales.

Do not assume a paid advertising budget.

## 14. Supplier management

Maintain a searchable supplier directory.

Include:

- Contact details
- Product catalogue
- Purchase history
- Price history
- Delivery timelines
- Minimum order quantities
- Quality assessments
- Payment terms
- Alternative suppliers

Support purchase orders and pending deliveries.

## 15. Tasks and daily operations

Build an integrated task management system.

Support:

- Daily to-do lists
- Recurring tasks
- Founder assignments
- Priorities
- Deadlines
- Subtasks
- Reminders
- Dependencies
- Meeting notes
- Business decisions
- Idea backlog

Provide list, Kanban and calendar views.

Tasks should be automatically generated by relevant order, production and event workflows.

## 16. Analytics

Build interactive reports using actual database records.

Include:

- Revenue trends
- Profit trends
- Product performance
- Category performance
- Sales channel performance
- Customer retention
- Production efficiency
- Material wastage
- Inventory turnover
- Event performance
- Founder workload
- Average fulfilment time

Support date filters and comparisons between periods.

Allow drilling down from charts into underlying records.

Do not populate production dashboards with fabricated financial metrics.

## 17. Automation engine

Create an extensible internal automation system.

Examples:

- Confirmed order generates production tasks.
- Production scheduling reserves materials.
- Material consumption updates inventory and product costs.
- Quality approval enables packaging.
- Completed packaging creates a dispatch task.
- Confirmed payments update financial records.
- Delivered orders generate customer follow-up tasks.
- Low inventory generates purchase reminders.
- Event stock plans generate production requirements.
- Sales and profit update corresponding goals.

Every automation must be transactional or safely retryable, with protections against duplicate execution.

## 18. Integrations

Design modular adapters for future integrations with:

- Existing NIYARA website
- Razorpay payment webhooks
- India Post shipment tracking
- WhatsApp Business
- Google Calendar
- Instagram
- Pinterest

Inspect the existing website's product catalogue and payment architecture before implementing integrations.

Support importing products from its existing CSV catalogue.

Verify payment webhook signatures and process duplicate events safely.

Where credentials, permissions or supported APIs are unavailable, provide functional manual workflows and clearly label unconfigured integrations.

Never simulate a successful external integration.

## 19. Database architecture

Design a normalised relational database with appropriate foreign keys, indexes and constraints.

Include entities for:

- Users
- Customers
- Orders
- Order items
- Payments
- Refunds
- Shipments
- Products
- Product variants
- Collections
- Materials
- Material batches
- Inventory movements
- Stock reservations
- Bills of materials
- Workflow templates
- Production stages
- Production batches
- Labour logs
- Suppliers
- Purchases
- Expenses
- Financial ledger entries
- Founder accounts
- Events
- Event stock
- Booth layouts
- POS sales
- Goals
- Milestones
- Tasks
- Marketing content
- Attachments
- Notifications
- Audit logs
- Application settings

Preserve historical prices, costs and product details within completed transactions.

Use transactional operations for financial and inventory changes.

Implement appropriate deletion restrictions for historical business records.

## 20. Implementation roadmap

Build the application incrementally, with working end-to-end functionality at each stage.

### Phase 1: Business foundations

- Application shell
- Authentication
- Database
- Dashboard
- Customers
- Orders
- Production workflows
- Inventory
- Expenses
- Basic finance reports

### Phase 2: Product and financial intelligence

- Product Lab
- Manufacturing recipes
- Product costing
- Supplier management
- Founder accounts
- Advanced financial reports

### Phase 3: Exhibitions and retail

- Event management
- Stock planning
- Booth layout designer
- Point of Sale
- Event analytics

### Phase 4: Business growth

- Goals
- Tasks
- Calendar
- Marketing Studio
- Advanced analytics
- Automation engine

### Phase 5: Integrations and optimisation

- Website integration
- Payment integration
- Shipment integration
- Offline support
- Performance optimisation
- Security review

## 21. Initial sample catalogue

Provide optional, clearly labelled demonstration data for:

- Sakura Bloom
- Royal Reverie
- Sunflower earrings
- Daisy Heart earrings
- Botanical pendants
- Bougainvillea and Anchusa bookmarks
- Anchusa bookmarks
- Mixed floral bookmarks
- Floral hair clips
- Wedding bouquet preservation frames
- Anniversary preservation frames

Use sample data only in development or an explicitly enabled demonstration mode.

Provide an option to remove all demonstration records.

## 22. Testing and acceptance criteria

Verify complete business workflows, including:

1. Create a customer and a multi-product order.
2. Record a partial payment.
3. Reserve production materials.
4. Manufacture products through their individual stages.
5. Record actual material consumption and labour.
6. Complete quality checks.
7. Package and dispatch the order.
8. Record final payment and delivery.
9. Verify inventory and financial reports.
10. Cancel an order and release unused reservations.
11. Process a refund.
12. Plan exhibition stock.
13. Complete a booth sale.
14. Reconcile unsold exhibition stock.
15. Calculate event profitability.
16. Record a founder-paid expense and reimburse it.
17. Export business records.

Test authentication, permissions, mobile responsiveness, duplicate submissions, financial calculations and concurrent inventory updates.

## 23. Development instructions

Do not build a static dashboard or a collection of disconnected mock screens.

All implemented modules must use persistent data and provide functional interactions.

Start by:

1. Inspecting the repository and infrastructure.
2. Creating `AGENTS.md` with development conventions.
3. Creating `ARCHITECTURE.md`.
4. Creating `ROADMAP.md` with a detailed implementation checklist.
5. Designing the database schema.
6. Implementing the shared design system.
7. Building Phase 1 with working end-to-end flows.
8. Running automated tests and resolving failures.
9. Proceeding to subsequent phases in dependency order.

Maintain `ROADMAP.md` throughout development, recording completed functionality, pending work, technical decisions and known limitations.

Provide a straightforward local development setup and a documented Cloudflare deployment process.

Do not deploy publicly, purchase services, modify live DNS or alter the existing website without approval.

Make reasonable technical decisions independently and document them. Avoid asking unnecessary questions.

Prioritise reliability, usability, financial accuracy, data integrity and maintainability over decorative features.

Begin implementation now.