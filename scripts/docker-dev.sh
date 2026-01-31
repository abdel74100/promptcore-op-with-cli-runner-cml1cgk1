#!/bin/bash

# Docker Development Helper Script
# Usage: ./scripts/docker-dev.sh [command]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Helper functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        log_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
}

# Start all services
start() {
    log_info "Starting all Docker services..."
    docker-compose up -d
    log_info "Services started successfully!"
    log_info "PostgreSQL: localhost:5432"
    log_info "Redis: localhost:6379"
    log_info "Meilisearch: http://localhost:7700"
    log_info "Meilisearch Admin: http://localhost:7700 (Master Key: masterKey)"
}

# Stop all services
stop() {
    log_info "Stopping all Docker services..."
    docker-compose down
    log_info "Services stopped successfully!"
}

# Restart all services
restart() {
    log_info "Restarting all Docker services..."
    docker-compose restart
    log_info "Services restarted successfully!"
}

# View logs
logs() {
    if [ -z "$2" ]; then
        docker-compose logs -f
    else
        docker-compose logs -f "$2"
    fi
}

# Show status
status() {
    docker-compose ps
}

# Clean up (remove volumes)
clean() {
    log_warn "This will remove all Docker containers, networks, and volumes."
    read -p "Are you sure? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "Cleaning up..."
        docker-compose down -v
        log_info "Cleanup completed!"
    else
        log_info "Cleanup cancelled."
    fi
}

# Database shell
db_shell() {
    log_info "Connecting to PostgreSQL..."
    docker-compose exec postgres psql -U postgres -d ecommerce
}

# Redis CLI
redis_cli() {
    log_info "Connecting to Redis..."
    docker-compose exec redis redis-cli
}

# Run database migrations
migrate() {
    log_info "Running Prisma migrations..."
    if [ -d "apps/api" ]; then
        cd apps/api
        pnpm prisma migrate dev
        cd ../..
    else
        log_error "API directory not found"
        exit 1
    fi
}

# Seed database
seed() {
    log_info "Seeding database..."
    if [ -d "apps/api" ]; then
        cd apps/api
        pnpm prisma db seed
        cd ../..
    else
        log_error "API directory not found"
        exit 1
    fi
}

# Reset database
reset_db() {
    log_warn "This will reset the database and lose all data."
    read -p "Are you sure? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "Resetting database..."
        if [ -d "apps/api" ]; then
            cd apps/api
            pnpm prisma migrate reset --force
            cd ../..
        else
            log_error "API directory not found"
            exit 1
        fi
    else
        log_info "Database reset cancelled."
    fi
}

# Backup database
backup_db() {
    log_info "Creating database backup..."
    BACKUP_FILE="backup_$(date +%Y%m%d_%H%M%S).sql"
    docker-compose exec -T postgres pg_dump -U postgres ecommerce > "$BACKUP_FILE"
    log_info "Backup created: $BACKUP_FILE"
}

# Restore database
restore_db() {
    if [ -z "$2" ]; then
        log_error "Please provide backup file: ./scripts/docker-dev.sh restore <backup_file>"
        exit 1
    fi
    
    if [ ! -f "$2" ]; then
        log_error "Backup file not found: $2"
        exit 1
    fi
    
    log_warn "This will restore the database and overwrite existing data."
    read -p "Are you sure? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "Restoring database from $2..."
        docker-compose exec -T postgres psql -U postgres ecommerce < "$2"
        log_info "Database restored successfully!"
    else
        log_info "Database restore cancelled."
    fi
}

# Health check
health() {
    log_info "Checking service health..."
    
    # Check PostgreSQL
    if docker-compose exec postgres pg_isready -U postgres &> /dev/null; then
        log_info "✓ PostgreSQL is healthy"
    else
        log_error "✗ PostgreSQL is not responding"
    fi
    
    # Check Redis
    if docker-compose exec redis redis-cli ping &> /dev/null; then
        log_info "✓ Redis is healthy"
    else
        log_error "✗ Redis is not responding"
    fi
    
    # Check Meilisearch
    if curl -s http://localhost:7700/health &> /dev/null; then
        log_info "✓ Meilisearch is healthy"
    else
        log_error "✗ Meilisearch is not responding"
    fi
}

# Show help
show_help() {
    cat << EOF
Docker Development Helper Script

Usage: ./scripts/docker-dev.sh [command]

Commands:
  start         Start all Docker services
  stop          Stop all Docker services
  restart       Restart all Docker services
  logs [svc]    View logs (optionally for specific service)
  status        Show service status
  clean         Remove all containers, networks, and volumes
  
Database:
  db-shell      Open PostgreSQL shell
  migrate       Run Prisma migrations
  seed          Seed database with initial data
  reset-db      Reset database (WARNING: deletes all data)
  backup-db     Create database backup
  restore-db    Restore database from backup file
  
Other:
  redis-cli     Open Redis CLI
  health        Check health of all services
  help          Show this help message

Examples:
  ./scripts/docker-dev.sh start
  ./scripts/docker-dev.sh logs postgres
  ./scripts/docker-dev.sh backup-db
  ./scripts/docker-dev.sh restore-db backup_20240130_120000.sql

EOF
}

# Main script
check_docker

case "$1" in
    start)
        start
        ;;
    stop)
        stop
        ;;
    restart)
        restart
        ;;
    logs)
        logs "$@"
        ;;
    status)
        status
        ;;
    clean)
        clean
        ;;
    db-shell)
        db_shell
        ;;
    redis-cli)
        redis_cli
        ;;
    migrate)
        migrate
        ;;
    seed)
        seed
        ;;
    reset-db)
        reset_db
        ;;
    backup-db)
        backup_db
        ;;
    restore-db)
        restore_db "$@"
        ;;
    health)
        health
        ;;
    help|--help|-h|"")
        show_help
        ;;
    *)
        log_error "Unknown command: $1"
        show_help
        exit 1
        ;;
esac
