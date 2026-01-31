#!/bin/bash

# Docker Production Management Script
# Handles production-like builds and deployments

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${BLUE}ℹ ${1}${NC}"
}

print_success() {
    echo -e "${GREEN}✓ ${1}${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ ${1}${NC}"
}

print_error() {
    echo -e "${RED}✗ ${1}${NC}"
}

# Check if Docker is running
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
    print_success "Docker is running"
}

# Build production images
build_images() {
    print_info "Building production Docker images..."
    
    # Build API image
    print_info "Building API image..."
    docker build -f docker/api/Dockerfile -t ecommerce-api:latest .
    
    # Build Web image
    print_info "Building Web image..."
    docker build -f docker/web/Dockerfile -t ecommerce-web:latest .
    
    print_success "Production images built successfully"
}

# Run production containers
run_production() {
    print_info "Starting production containers..."
    
    # Start services
    docker-compose -f docker-compose.prod.yml up -d
    
    print_success "Production containers started"
    print_info "API running at: http://localhost:3000"
    print_info "Web running at: http://localhost:3001"
}

# Stop production containers
stop_production() {
    print_info "Stopping production containers..."
    docker-compose -f docker-compose.prod.yml down
    print_success "Production containers stopped"
}

# Clean production images
clean_images() {
    print_warning "Removing production Docker images..."
    
    docker rmi ecommerce-api:latest || true
    docker rmi ecommerce-web:latest || true
    
    print_success "Production images removed"
}

# Health check
health_check() {
    print_info "Checking service health..."
    
    # Check API
    if curl -f http://localhost:3000/api/health > /dev/null 2>&1; then
        print_success "API is healthy"
    else
        print_error "API is not responding"
    fi
    
    # Check Web
    if curl -f http://localhost:3001 > /dev/null 2>&1; then
        print_success "Web is healthy"
    else
        print_error "Web is not responding"
    fi
}

# Show usage
usage() {
    echo "Usage: $0 {build|start|stop|restart|clean|health}"
    echo ""
    echo "Commands:"
    echo "  build    - Build production Docker images"
    echo "  start    - Start production containers"
    echo "  stop     - Stop production containers"
    echo "  restart  - Restart production containers"
    echo "  clean    - Remove production images"
    echo "  health   - Check service health"
    exit 1
}

# Main script
check_docker

case "${1:-}" in
    build)
        build_images
        ;;
    start)
        run_production
        ;;
    stop)
        stop_production
        ;;
    restart)
        stop_production
        build_images
        run_production
        ;;
    clean)
        stop_production
        clean_images
        ;;
    health)
        health_check
        ;;
    *)
        usage
        ;;
esac

print_success "Done!"
