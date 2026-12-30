# KMS / Vault secret injection

terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    vault = {
      source  = "hashicorp/vault"
      version = "~> 4.0"
    }
  }
}

variable "region" {
  type    = string
  default = "eu-central-1"
}

# KMS key for field-level encryption (AES-256-GCM PII: National ID / PIN)
resource "aws_kms_key" "kpay_pii" {
  description             = "KPay PII field-level encryption key"
  deletion_window_in_days = 30
  tags = { Name = "kpay-pii-key", environment = "production" }
}

resource "aws_kms_alias" "kpay_pii" {
  name          = "alias/kpay-pii"
  target_key_id = aws_kms_key.kpay_pii.id
}

# Secrets Manager entries (runtime injection into ECS/Fargate task env)
resource "aws_secretsmanager_secret" "mpesa" {
  name        = "kpay/mpesa"
  description = "M-Pesa Daraja credentials"
  recovery_window_in_days = 7
  tags = { Name = "kpay-mpesa-secret" }
}

resource "aws_secretsmanager_secret_version" "mpesa" {
  secret_id     = aws_secretsmanager_secret.mpesa.id
  secret_string = jsonencode({
    consumer_key = var.mpesa_consumer_key
    consumer_secret = var.mpesa_consumer_secret
    passkey = var.mpesa_passkey
    shortcode = var.mpesa_shortcode
  })
}

resource "aws_secretsmanager_secret" "kra" {
  name        = "kpay/kra"
  description = "KRA eTIMS / IPRS credentials"
  recovery_window_in_days = 7
}

resource "aws_secretsmanager_secret_version" "kra" {
  secret_id     = aws_secretsmanager_secret.kra.id
  secret_string = jsonencode({
    etims_username = var.etims_username
    etims_password = var.etims_password
    kra_pin = var.kra_pin
    iprs_api_key = var.iprs_api_key
  })
}

# Vault secrets path (alternative injection source)
variable "vault_addr" {
  type    = string
  default = "https://vault.kpay.example"
}

provider "vault" {
  address = var.vault_addr
}

# Vault KV secret for signing keys (JWT, QR, NFC)
resource "vault_generic_secret" "kpay_signing" {
  path = "kpay/signing"
  data_json = jsonencode({
    jwt_secret      = var.jwt_secret
    qr_secret_key   = var.qr_secret_key
    nfc_secret_key  = var.nfc_secret_key
    idem_namespace  = "kpay:idem"
  })
}

variable "db_password" {
  type = string
  sensitive = true
}
variable "mpesa_consumer_key" { type = string }
variable "mpesa_consumer_secret" { type = string }
variable "mpesa_passkey" { type = string }
variable "mpesa_shortcode" { type = string }
variable "etims_username" { type = string }
variable "etims_password" { type = string }
variable "kra_pin" { type = string }
variable "iprs_api_key" { type = string }
variable "jwt_secret" { type = string }
variable "qr_secret_key" { type = string }
variable "nfc_secret_key" { type = string }
