### 📈 Trading core
- [ ] Implement `/prices/stream` FastAPI WebSocket using uvicorn/uvloop (see FastAPI docs)  <!--turn0search5-->
- [ ] Integrate Recharts price widget in `<PriceTicker>` component
- [ ] Add market/limit/GTC order types with state machine
- [ ] Implement price alerts with threshold configurations
- [ ] Create gold/fiat conversion calculator with historical rates
- [ ] Add order batch processing for institutional clients
- [ ] Implement multi-tier fee structure based on trading volume

### 🔒 Security & Compliance
- [ ] Swap Discord OAuth with Auth0 (OAuth 2.1, FAPI)  <!--turn0search7-->
- [ ] Add pgcrypto column-level encryption for `users.ssn`
- [ ] Enforce OWASP ASVS L2 headers & rate limits  <!--turn0search9-->
- [ ] Implement KYC/AML verification integration with SumSub
- [ ] Create audit trail for all sensitive operations (JWT-signed)
- [ ] Set up intrusion detection for suspicious trading patterns
- [ ] Implement regulatory reporting for large transactions

### 🗄️ Data & Search
- [ ] Enable `CREATE EXTENSION pg_trgm;` and `GIN` index on `page.slug`  <!--turn0search4-->
- [ ] Create `orders_YYYYMM` partitions; monthly detach & archive
- [ ] Implement tiered price data caching system (memory→Redis→Postgres)
- [ ] Create analytics dashboard with daily trading volume metrics
- [ ] Set up real-time market data synchronization with gold spot prices
- [ ] Add historical price data visualization with custom date ranges

### ⚙️ DevOps
- [ ] Configure Turborepo Remote Cache on Vercel  <!--turn0search8-->
- [ ] Celery Beat nightly Firecrawl refresh  <!--turn0search6-->
- [ ] Set up CI/CD pipeline with automated security scanning
- [ ] Implement blue/green deployment for zero-downtime updates
- [ ] Create disaster recovery plan with regular backup testing
- [ ] Set up performance monitoring for trading system latency

### 🌟 Customer Experience
- [ ] Implement account balance widgets with real-time updates
- [ ] Create guided onboarding flow for new traders
- [ ] Add portfolio performance tracking and visualization
- [ ] Implement notification preferences management
- [ ] Create mobile-responsive trading interface
- [ ] Add dark/light theme support based on user preference
- [ ] Implement customizable dashboard layout for users

### 💡 Business Intelligence
- [ ] Set up user cohort analysis based on trading patterns
- [ ] Create revenue forecasting models based on trading volume
- [ ] Implement A/B testing framework for UI enhancements
- [ ] Create customer segmentation based on portfolio size
- [ ] Add funnel analysis for conversion optimization
- [ ] Implement churn prediction and prevention system
