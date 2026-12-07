# Backend Deployment Guide

Complete guide for deploying the Printing Press Accounting System backend to production.

## Pre-Deployment Checklist

- [ ] Node.js 18+ installed on server
- [ ] SQLite3 installed
- [ ] PM2 installed globally (`npm install -g pm2`)
- [ ] Nginx installed and configured
- [ ] SSL/TLS certificates obtained (Let's Encrypt)
- [ ] Firewall rules configured
- [ ] Backup strategy in place
- [ ] Monitoring tools configured
- [ ] All environment variables set
- [ ] Database migrations tested
- [ ] API endpoints tested

## VPS Deployment (Ubuntu 22.04)

### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Install SQLite3
sudo apt install -y sqlite3

# Create application user
sudo useradd -m -s /bin/bash accounting
sudo usermod -aG sudo accounting
```

### 2. Application Setup

```bash
# Switch to application user
sudo su - accounting

# Clone repository
git clone <repository-url> accounting-api
cd accounting-api/backend

# Install dependencies
npm install --production

# Copy environment file
cp .env.example .env

# Edit environment variables
nano .env
# Set:
# NODE_ENV=production
# JWT_SECRET=<generate-strong-secret>
# DB_PATH=/home/accounting/data/accounting.db
# CORS_ORIGIN=https://yourdomain.com
```

### 3. Database Setup

```bash
# Create data directory
mkdir -p /home/accounting/data/backups

# Run migrations
npm run migrate

# Seed initial data
npm run seed

# Verify database
sqlite3 /home/accounting/data/accounting.db ".tables"
```

### 4. PM2 Configuration

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'accounting-api',
    script: './server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    ignore_watch: ['node_modules', 'logs', 'data'],
    env_production: {
      NODE_ENV: 'production'
    }
  }]
};
```

Start with PM2:

```bash
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

### 5. Nginx Configuration

Create `/etc/nginx/sites-available/accounting-api`:

```nginx
upstream accounting_api {
    server 127.0.0.1:5000;
    keepalive 64;
}

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Certificates
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # SSL Configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Logging
    access_log /var/log/nginx/accounting-api-access.log;
    error_log /var/log/nginx/accounting-api-error.log;

    # Proxy Configuration
    location / {
        proxy_pass http://accounting_api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Rate Limiting
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=100r/m;
    limit_req zone=api_limit burst=200 nodelay;
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/accounting-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. SSL Certificate Setup

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

### 7. Firewall Configuration

```bash
# Enable UFW
sudo ufw enable

# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP
sudo ufw allow 80/tcp

# Allow HTTPS
sudo ufw allow 443/tcp

# Verify rules
sudo ufw status
```

### 8. Backup Configuration

Create `/home/accounting/backup.sh`:

```bash
#!/bin/bash

BACKUP_DIR="/home/accounting/data/backups"
RETENTION_DAYS=30

# Create backup
cd /home/accounting/accounting-api/backend
npm run backup

# Remove old backups
find $BACKUP_DIR -name "accounting_*.db" -mtime +$RETENTION_DAYS -delete

echo "Backup completed at $(date)" >> /home/accounting/backup.log
```

Add to crontab:

```bash
crontab -e
# Add: 0 2 * * * /home/accounting/backup.sh
```

### 9. Monitoring Setup

```bash
# Install Node.js monitoring
npm install -g pm2-logrotate
pm2 install pm2-logrotate

# Configure log rotation
pm2 set pm2-logrotate:max_size 100M
pm2 set pm2-logrotate:retain 7

# Monitor application
pm2 monit
```

### 10. Health Checks

```bash
# Test API health
curl https://yourdomain.com/health

# View logs
pm2 logs accounting-api

# Check PM2 status
pm2 status
```

## Docker Deployment

### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install --production

# Copy application
COPY . .

# Create data directory
RUN mkdir -p data/backups logs

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:5000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application
CMD ["npm", "start"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  accounting-api:
    build: .
    container_name: accounting-api
    ports:
      - "5000:5000"
    environment:
      NODE_ENV: production
      PORT: 5000
      DB_PATH: /app/data/accounting.db
      JWT_SECRET: ${JWT_SECRET}
      CORS_ORIGIN: ${CORS_ORIGIN}
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    restart: unless-stopped
    networks:
      - accounting-network

  nginx:
    image: nginx:alpine
    container_name: accounting-nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - accounting-api
    restart: unless-stopped
    networks:
      - accounting-network

networks:
  accounting-network:
    driver: bridge
```

Deploy with Docker:

```bash
# Build and start
docker-compose up -d

# View logs
docker-compose logs -f accounting-api

# Stop services
docker-compose down
```

## Kubernetes Deployment

### Deployment YAML

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: accounting-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: accounting-api
  template:
    metadata:
      labels:
        app: accounting-api
    spec:
      containers:
      - name: accounting-api
        image: accounting-api:latest
        ports:
        - containerPort: 5000
        env:
        - name: NODE_ENV
          value: "production"
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: accounting-secrets
              key: jwt-secret
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
        volumeMounts:
        - name: data
          mountPath: /app/data
      volumes:
      - name: data
        persistentVolumeClaim:
          claimName: accounting-data-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: accounting-api-service
spec:
  selector:
    app: accounting-api
  ports:
  - protocol: TCP
    port: 80
    targetPort: 5000
  type: LoadBalancer
```

Deploy to Kubernetes:

```bash
kubectl apply -f deployment.yaml
kubectl get pods
kubectl logs -f <pod-name>
```

## Monitoring & Logging

### PM2 Monitoring

```bash
# Real-time monitoring
pm2 monit

# View logs
pm2 logs accounting-api

# Restart application
pm2 restart accounting-api

# Stop application
pm2 stop accounting-api
```

### System Monitoring

```bash
# CPU and Memory
top

# Disk usage
df -h

# Network connections
netstat -tlnp | grep 5000
```

### Log Aggregation

For production, consider:
- ELK Stack (Elasticsearch, Logstash, Kibana)
- Splunk
- Datadog
- New Relic

## Performance Tuning

### Node.js Optimization

```bash
# Increase file descriptors
ulimit -n 65536

# Set in /etc/security/limits.conf
accounting soft nofile 65536
accounting hard nofile 65536
```

### Database Optimization

```bash
# Analyze database
sqlite3 /home/accounting/data/accounting.db "ANALYZE;"

# Vacuum database
sqlite3 /home/accounting/data/accounting.db "VACUUM;"
```

### Nginx Optimization

```nginx
# In nginx.conf
worker_processes auto;
worker_connections 2048;
keepalive_timeout 65;
gzip on;
gzip_types text/plain text/css application/json application/javascript;
```

## Troubleshooting

### Application Won't Start

```bash
# Check logs
pm2 logs accounting-api

# Check port availability
lsof -i :5000

# Check Node.js version
node --version

# Check dependencies
npm list
```

### Database Issues

```bash
# Check database integrity
sqlite3 /home/accounting/data/accounting.db "PRAGMA integrity_check;"

# Restore from backup
cp /home/accounting/data/backups/accounting_*.db /home/accounting/data/accounting.db
```

### Performance Issues

```bash
# Check memory usage
pm2 monit

# Check database query performance
sqlite3 /home/accounting/data/accounting.db ".timer on"

# Increase memory limit
pm2 set max_memory_restart 1G
```

## Rollback Procedure

```bash
# Stop current version
pm2 stop accounting-api

# Restore previous database backup
cp /home/accounting/data/backups/accounting_previous.db /home/accounting/data/accounting.db

# Revert code
git checkout previous-version

# Reinstall dependencies
npm install --production

# Start application
pm2 start accounting-api

# Verify
curl https://yourdomain.com/health
```

## Maintenance

### Regular Tasks

- **Daily**: Monitor logs and health checks
- **Weekly**: Review performance metrics
- **Monthly**: Database optimization and backups
- **Quarterly**: Security updates and patches
- **Annually**: Capacity planning and upgrades

### Update Procedure

```bash
# Pull latest code
git pull origin main

# Install dependencies
npm install --production

# Run migrations
npm run migrate

# Restart application
pm2 restart accounting-api

# Verify
curl https://yourdomain.com/health
```

## Support

For deployment issues, check:
- Application logs: `pm2 logs accounting-api`
- Nginx logs: `/var/log/nginx/accounting-api-error.log`
- System logs: `journalctl -u nginx`
- PM2 logs: `pm2 logs`
