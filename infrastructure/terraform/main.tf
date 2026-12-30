# Cloud VPC, managed Postgres, Redis cluster
terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "region" {
  description = "AWS region"
  type        = string
  default     = "eu-central-1" # Nairobi-ish / EU for demo
}

provider "aws" {
  region = var.region
}

# VPC
resource "aws_vpc" "kpay" {
  cidr_block = "10.0.0.0/16"
  tags = { Name = "kpay-vpc", environment = "production" }
}

# Subnets (private for services, public for ALB)
resource "aws_subnet" "services" {
  count             = 2
  vpc_id            = aws_vpc.kpay.id
  cidr_block        = "10.0.${count.index}.0/24"
  availability_zone = element(data.aws_availability_zones.available.names, count.index)
  tags = { Name = "kpay-subnet-${count.index}" }
}

data "aws_availability_zones" "available" {
  state = "available"
}

# Managed Postgres (RDS)
resource "aws_db_instance" "kpay_ledger" {
  identifier       = "kpay-ledger"
  engine           = "postgres"
  engine_version   = "16"
  instance_class   = "db.t3.medium"
  allocated_storage = 100
  username         = "kpay"
  password         = var.db_password
  db_name          = "kpay_ledger"
  vpc_security_group_ids = [aws_security_group.db.id]
  db_subnet_group_name   = aws_db_subnet_group.kpay.id
  backup_retention_period = 7
  multi_az               = true
  skip_final_snapshot    = true
  tags = { Name = "kpay-ledger-db" }
}

resource "aws_db_subnet_group" "kpay" {
  name       = "kpay-db-subnet-group"
  subnet_ids = aws_subnet.services[*].id
  tags = { Name = "kpay-db-subnet-group" }
}

resource "aws_security_group" "db" {
  name        = "kpay-db-sg"
  description = "Allow Postgres access from services only"
  vpc_id      = aws_vpc.kpay.id
  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/16"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Redis cluster (Elasticache)
resource "aws_elasticache_replication_group" "kpay_redis" {
  replication_group_id       = "kpay-redis"
  replication_group_description = "KPay Redis for idempotency, rate limiting, job queues"
  node_type                  = "cache.t3.medium"
  num_cache_clusters         = 2
  automatic_failover_enabled = true
  transit_encryption_enabled = true
  at_rest_encryption_enabled = true
  subnet_group_name          = aws_elasticache_subnet_group.kpay.id
  security_group_ids         = [aws_security_group.redis.id]
  tags = { Name = "kpay-redis" }
}

resource "aws_elasticache_subnet_group" "kpay" {
  name       = "kpay-redis-subnet-group"
  subnet_ids = aws_subnet.services[*].id
  tags = { Name = "kpay-redis-subnet-group" }
}

resource "aws_security_group" "redis" {
  name        = "kpay-redis-sg"
  description = "Allow Redis access from services"
  vpc_id      = aws_vpc.kpay.id
  ingress {
    from_port   = 6379
    to_port     = 6379
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/16"]
  }
}

# Outputs
output "db_endpoint" {
  value = aws_db_instance.kpay_ledger.endpoint
}
output "redis_endpoint" {
  value = aws_elasticache_replication_group.kpay_redis.primary_endpoint_address
}
