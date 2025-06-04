import {
  PrismaClient,
  CurrencyType,
  TwoFactorMethod,
  EntityType,
  RetentionPeriod,
  AccountDeletionStatus
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function generateHash(data: string): Promise<string> {
  return crypto.createHash('sha256').update(data).digest('hex');
}

async function main() {
  console.log('Seeding database...');

  // Create admin user
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      username: 'admin',
      emailVerified: new Date(),
      is_active: true,
      twoFactorEnabled: false,
      twoFactorRecoveryCodes: [],
      profile: {
        create: {
          fullName: 'Admin User',
          country: 'US',
          isKycVerified: true,
          kycLevel: 2
        }
      },
      adminDashboardSettings: {
        create: {
          widgetsConfig: JSON.stringify({
            layout: [
              { i: 'transactions', x: 0, y: 0, w: 6, h: 4 },
              { i: 'orders', x: 6, y: 0, w: 6, h: 4 },
              { i: 'users', x: 0, y: 4, w: 6, h: 4 },
              { i: 'kyc', x: 6, y: 4, w: 6, h: 4 }
            ],
            widgets: [
              { id: 'transactions', title: 'Recent Transactions', type: 'transaction-list' },
              { id: 'orders', title: 'Recent Orders', type: 'order-list' },
              { id: 'users', title: 'New Users', type: 'user-list' },
              { id: 'kyc', title: 'KYC Verification Requests', type: 'kyc-list' }
            ]
          })
        }
      }
      ,notificationPreference: {
        create: {
          email: true,
          push: true,
          sms: false,
          marketing: false,
          security: true
        }
      }
    }
  });

  console.log('Created admin user:', adminUser.id);

  // Seed default roles
  const adminRole = await prisma.role.upsert({
    where: { name: 'Admin' },
    update: {},
    create: {
      name: 'Admin',
      description: 'Administrator with full access'
    }
  });

  await prisma.role.upsert({
    where: { name: 'Manager' },
    update: {},
    create: {
      name: 'Manager',
      description: 'Management role with elevated permissions'
    }
  });

  await prisma.role.upsert({
    where: { name: 'Customer' },
    update: {},
    create: {
      name: 'Customer',
      description: 'Standard customer access'
    }
  });

  // Assign admin user to Admin role
  await prisma.userRole.upsert({
    where: {
      userId_roleId: { userId: adminUser.id, roleId: adminRole.id }
    },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: adminRole.id
    }
  });

  // Create demo user
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      name: 'Demo User',
      username: 'demo',
      emailVerified: new Date(),
      is_active: true,
      twoFactorEnabled: true,
      twoFactorSecret: await bcrypt.hash('JBSWY3DPEHPK3PXP', 10),
      twoFactorMethod: TwoFactorMethod.APP,
      twoFactorRecoveryCodes: await Promise.all(['1234-5678', '8765-4321'].map(c => bcrypt.hash(c, 10))),
      profile: {
        create: {
          fullName: 'Demo User',
          country: 'US',
          isKycVerified: true,
          kycLevel: 1
        }
      },
      userDashboardSettings: {
        create: {
          widgetsConfig: JSON.stringify({
            layout: [
              { i: 'balance', x: 0, y: 0, w: 12, h: 2 },
              { i: 'transactions', x: 0, y: 2, w: 6, h: 4 },
              { i: 'orders', x: 6, y: 2, w: 6, h: 4 }
            ],
            widgets: [
              { id: 'balance', title: 'Account Balance', type: 'balance-summary' },
              { id: 'transactions', title: 'Recent Transactions', type: 'transaction-list' },
              { id: 'orders', title: 'Recent Orders', type: 'order-list' }
            ]
          })
        }
      }
      ,notificationPreference: {
        create: {
          email: true,
          push: true,
          sms: false,
          marketing: true,
          security: true
        }
      }
    }
  });

  console.log('Created demo user:', demoUser.id);

  // Seed example KYC verification requests so the admin dashboard has data
  const kycPendingUser = await prisma.user.create({
    data: {
      email: 'kyc-pending@example.com',
      name: 'KYC Pending',
      username: 'kyc-pending',
      emailVerified: new Date(),
      is_active: true,
      profile: {
        create: {
          fullName: 'KYC Pending',
          country: 'US',
          isKycVerified: false,
          kycLevel: 0
        }
      },
      notificationPreference: {
        create: {
          email: true,
          push: true,
          sms: false,
          marketing: false,
          security: true
        }
      }
    }
  });

  await prisma.kYCVerification.create({
    data: {
      user_id: kycPendingUser.id,
      status: 'PENDING',
      document_type: 'PASSPORT',
      document_front: '/docs/kyc-pending/front.jpg',
      document_back: '/docs/kyc-pending/back.jpg',
      selfie: '/docs/kyc-pending/selfie.jpg'
    }
  });

  const kycVerifiedUser = await prisma.user.create({
    data: {
      email: 'kyc-verified@example.com',
      name: 'KYC Verified',
      username: 'kyc-verified',
      emailVerified: new Date(),
      is_active: true,
      profile: {
        create: {
          fullName: 'KYC Verified',
          country: 'US',
          isKycVerified: true,
          kycLevel: 1
        }
      },
      notificationPreference: {
        create: {
          email: true,
          push: true,
          sms: false,
          marketing: false,
          security: true
        }
      }
    }
  });

  await prisma.kYCVerification.create({
    data: {
      user_id: kycVerifiedUser.id,
      status: 'VERIFIED',
      document_type: 'DRIVERS_LICENSE',
      document_front: '/docs/kyc-verified/front.jpg',
      document_back: '/docs/kyc-verified/back.jpg',
      selfie: '/docs/kyc-verified/selfie.jpg'
    }
  });

  const kycRejectedUser = await prisma.user.create({
    data: {
      email: 'kyc-rejected@example.com',
      name: 'KYC Rejected',
      username: 'kyc-rejected',
      emailVerified: new Date(),
      is_active: true,
      profile: {
        create: {
          fullName: 'KYC Rejected',
          country: 'US',
          isKycVerified: false,
          kycLevel: 0
        }
      },
      notificationPreference: {
        create: {
          email: true,
          push: true,
          sms: false,
          marketing: false,
          security: true
        }
      }
    }
  });

  await prisma.kYCVerification.create({
    data: {
      user_id: kycRejectedUser.id,
      status: 'REJECTED',
      document_type: 'ID_CARD',
      document_front: '/docs/kyc-rejected/front.jpg',
      document_back: '/docs/kyc-rejected/back.jpg',
      selfie: '/docs/kyc-rejected/selfie.jpg',
      rejection_reason: 'Document expired'
    }
  });

  // Demo user with KYC in review
  const kycInReviewUser = await prisma.user.create({
    data: {
      email: 'kyc-inreview@example.com',
      name: 'KYC In Review',
      username: 'kyc-inreview',
      emailVerified: new Date(),
      is_active: true,
      profile: {
        create: {
          fullName: 'KYC In Review',
          country: 'US',
          isKycVerified: false,
          kycLevel: 0
        }
      },
      notificationPreference: {
        create: {
          email: true,
          push: true,
          sms: false,
          marketing: false,
          security: true
        }
      }
    }
  });

  await prisma.kYCVerification.create({
    data: {
      user_id: kycInReviewUser.id,
      status: 'IN_REVIEW',
      document_type: 'PASSPORT',
      document_front: '/docs/kyc-inreview/front.jpg',
      document_back: '/docs/kyc-inreview/back.jpg',
      selfie: '/docs/kyc-inreview/selfie.jpg'
    }
  });

  // Demo user with no KYC submitted yet
  const kycNotSubmittedUser = await prisma.user.create({
    data: {
      email: 'kyc-not-submitted@example.com',
      name: 'KYC Not Submitted',
      username: 'kyc-not-submitted',
      emailVerified: new Date(),
      is_active: true,
      profile: {
        create: {
          fullName: 'KYC Not Submitted',
          country: 'US',
          isKycVerified: false,
          kycLevel: 0
        }
      },
      notificationPreference: {
        create: {
          email: true,
          push: true,
          sms: false,
          marketing: false,
          security: true
        }
      }
    }
  });

  await prisma.kYCVerification.create({
    data: {
      user_id: kycNotSubmittedUser.id,
      status: 'NOT_SUBMITTED',
      document_type: 'PASSPORT',
      document_front: '/docs/kyc-not-submitted/front.jpg',
      document_back: '/docs/kyc-not-submitted/back.jpg',
      selfie: '/docs/kyc-not-submitted/selfie.jpg'
    }
  });
  
  // Create wallets for demo user
  const goldWallet = await prisma.wallet.upsert({
    where: {
      userId_currency: {
        userId: demoUser.id,
        currency: CurrencyType.XAU
      }
    },
    update: {},
    create: {
      userId: demoUser.id,
      currency: CurrencyType.XAU,
      balance: 0.5, // 0.5 ounces of gold
      isActive: true
    }
  });

  const usdWallet = await prisma.wallet.upsert({
    where: {
      userId_currency: {
        userId: demoUser.id,
        currency: CurrencyType.USD
      }
    },
    update: {},
    create: {
      userId: demoUser.id,
      currency: CurrencyType.USD,
      balance: 5000.00,
      isActive: true
    }
  });

  const irtWallet = await prisma.wallet.upsert({
    where: {
      userId_currency: {
        userId: demoUser.id,
        currency: CurrencyType.IRT
      }
    },
    update: {},
    create: {
      userId: demoUser.id,
      currency: CurrencyType.IRT,
      balance: 100000.00,
      isActive: true
    }
  });

  console.log('Created wallets for demo user');

  // Seed balance snapshots for the demo user
  const now = new Date();
  for (let i = 0; i < 5; i++) {
    const ts = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    await prisma.balanceSnapshot.create({
      data: {
        userId: demoUser.id,
        walletId: usdWallet.id,
        balance: 5000 - i * 100,
        balanceUsd: 5000 - i * 100,
        timestamp: ts,
        metadata: {}
      }
    });
  }
  console.log('Seeded balance snapshots for demo user');

  // Create some sample content
  const blogPost = await prisma.content.upsert({
    where: { slug: 'introduction-to-gold-investment' },
    update: {},
    create: {
      title: 'Introduction to Gold Investment',
      slug: 'introduction-to-gold-investment',
      content: `
# Introduction to Gold Investment

Gold has been a store of value for thousands of years. Unlike paper currency, coins or other assets, gold has maintained its value throughout the ages.

## Why Invest in Gold?

* **Hedge Against Inflation**: Gold prices tend to rise when the cost of living increases.
* **Diversification**: Gold has a negative correlation with stocks and other financial instruments.
* **Geopolitical Uncertainty**: Gold is often seen as a "crisis commodity" and tends to outperform during periods of geopolitical tension.
* **Growing Demand**: Emerging market economies are driving new wealth and increased demand for gold.

## How to Invest in Gold

There are multiple ways to invest in gold:

1. **Physical Gold**: Bullion, coins, and jewelry
2. **Gold ETFs**: Exchange-traded funds that track the price of gold
3. **Gold Mining Stocks**: Investing in companies that mine gold
4. **Gold Certificates**: Certificates that represent ownership of gold without physical possession
5. **Gold Futures and Options**: Derivatives based on gold prices

## Conclusion

As part of a diversified portfolio, gold can provide stability and act as insurance against economic uncertainty.
      `,
      excerpt: 'Learn about the fundamentals of gold investment and why it might be a good addition to your portfolio.',
      type: 'BLOG_POST',
      status: 'PUBLISHED',
      author_id: adminUser.id,
      published_at: new Date(),
      metadata: {
        featuredImage: '/images/gold-investment.jpg',
        seo: {
          title: 'Introduction to Gold Investment - Complete Guide',
          description: 'Learn about the fundamentals of gold investment and why it might be a good addition to your portfolio.',
          keywords: ['gold', 'investment', 'precious metals', 'portfolio diversification']
        }
      }
    }
  });

  // Create tags
  const investmentTag = await prisma.tag.upsert({
    where: { slug: 'investment' },
    update: {},
    create: {
      name: 'Investment',
      slug: 'investment',
      description: 'Articles about investment strategies and opportunities'
    }
  });

  const goldTag = await prisma.tag.upsert({
    where: { slug: 'gold' },
    update: {},
    create: {
      name: 'Gold',
      slug: 'gold',
      description: 'Articles about gold and precious metals'
    }
  });

  // Associate tags with content
  await prisma.contentTag.create({
    data: {
      content_id: blogPost.id,
      tag_id: investmentTag.id
    }
  });

  await prisma.contentTag.create({
    data: {
      content_id: blogPost.id,
      tag_id: goldTag.id
    }
  });

  console.log('Created sample content and tags');

  // Create a sample notification for the demo user
  await prisma.notification.create({
    data: {
      userId: demoUser.id,
      title: 'Welcome to MelliGold',
      message: 'Thank you for joining MelliGold! Explore our platform to discover the world of gold investment.',
      type: 'INFO',
      isRead: false
    }
  });

  console.log('Created sample notification');

  // Create audit log with hash chaining
  const firstAuditLog = await prisma.auditLog.create({
    data: {
      user_id: adminUser.id,
      action: 'CREATE',
      resource_type: 'USER',
      resource_id: demoUser.id.toString(),
      details: { email: demoUser.email },
      ip_address: '127.0.0.1',
      hash: await generateHash(`CREATE:USER:${demoUser.id}:${new Date().toISOString()}`)
    }
  });

  const secondAuditLog = await prisma.auditLog.create({
    data: {
      user_id: adminUser.id,
      action: 'CREATE',
      resource_type: 'WALLET',
      resource_id: goldWallet.id,
      details: { currency: goldWallet.currency, initialBalance: goldWallet.balance.toString() },
      ip_address: '127.0.0.1',
      previous_hash: firstAuditLog.hash,
      hash: await generateHash(`${firstAuditLog.hash}:CREATE:WALLET:${goldWallet.id}:${new Date().toISOString()}`)
    }
  });

  console.log('Created sample audit logs');

  await prisma.dataRetentionPolicy.upsert({
    where: { name: 'Transaction Records' },
    update: {},
    create: {
      name: 'Transaction Records',
      entityType: EntityType.TRANSACTION,
      retentionPeriod: RetentionPeriod.SEVEN_YEARS,
      requiresApproval: false,
      legalBasis: 'Financial regulations'
    }
  });

  console.log('Created data retention policy');

  // Create a sample account deletion request for the demo user
  await prisma.accountDeletionRequest.create({
    data: {
      userId: demoUser.id,
      status: AccountDeletionStatus.PENDING,
      requestedAt: new Date(),
      scheduledDeletionDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }
  });

  console.log('Created sample account deletion request');

  console.log('Database seeding complete');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  }); 