# ==============================================================================
# DISTRIBUTIVE COVERING & DISRUPTIONIQ — AWS CLOUD INFRASTRUCTURE (TERRAFORM)
# Region: ap-south-1 (Mumbai) • Multi-AZ Production Architecture
# ==============================================================================

terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "environment" {
  type    = string
  default = "production"
}

# 1. Amazon ECR Container Repositories (Node API + Python FastAPI ML Sidecar)
resource "aws_ecr_repository" "app_backend" {
  name                 = "distributive-covering-api-${var.environment}"
  image_tag_mutability = "IMMUTABLE"
  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_repository" "ml_sidecar" {
  name                 = "distributive-covering-ml-${var.environment}"
  image_tag_mutability = "IMMUTABLE"
  image_scanning_configuration {
    scan_on_push = true
  }
}

# 2. Amazon ECS Fargate Cluster & CloudWatch Log Group
resource "aws_ecs_cluster" "main" {
  name = "distributive-covering-${var.environment}"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_cloudwatch_log_group" "ecs_logs" {
  name              = "/ecs/distributive-covering-${var.environment}"
  retention_in_days = 30
}

# 3. Amazon S3 Forensic & Shipment Evidence Vault + KMS Encryption
resource "aws_kms_key" "evidence_kms" {
  description             = "KMS key for S3 Evidence, PDF/CSV Reports & Audit Trails"
  enable_key_rotation     = true
  deletion_window_in_days = 30
}

resource "aws_s3_bucket" "evidence_vault" {
  bucket = "distributive-covering-evidence-${var.environment}"
}

resource "aws_s3_bucket_server_side_encryption_configuration" "evidence_sse" {
  bucket = aws_s3_bucket.evidence_vault.id
  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.evidence_kms.arn
      sse_algorithm     = "aws:kms"
    }
  }
}

# 4. Amazon SQS + SNS Real-Time GPS Telematics & Alarm Bus
resource "aws_sns_topic" "critical_alerts" {
  name              = "distributive-covering-critical-alerts-${var.environment}"
  kms_master_key_id = aws_kms_key.evidence_kms.id
}

resource "aws_sqs_queue" "gps_telemetry" {
  name                      = "distributive-covering-gps-ingest-${var.environment}"
  message_retention_seconds = 345600
  kms_master_key_id         = aws_kms_key.evidence_kms.id
}

# 5. CloudWatch Alarm for ECS CPU & Latency Thresholds
resource "aws_cloudwatch_metric_alarm" "ecs_high_cpu" {
  alarm_name          = "distributive-covering-ecs-cpu-high-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = 60
  statistic           = "Average"
  threshold           = 75
  alarm_description   = "Triggers auto-scaling and SOC/Admin alert when ECS CPU > 75%"
  alarm_actions       = [aws_sns_topic.critical_alerts.arn]
}
