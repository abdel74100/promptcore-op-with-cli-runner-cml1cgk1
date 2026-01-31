import { UserRole, UserStatus } from '@prisma/client';

export const createMockUser = (overrides?: any) => {
  const baseUser = {
    id: 'user-test-123',
    email: 'test@example.com',
    password: '$2b$10$hashedpassword',
    firstName: 'Test',
    lastName: 'User',
    phone: '+1234567890',
    role: UserRole.CUSTOMER,
    status: UserStatus.ACTIVE,
    emailVerified: true,
    emailVerificationToken: null,
    emailVerificationExpires: null,
    resetPasswordToken: null,
    resetPasswordExpires: null,
    lastLoginAt: new Date(),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  return {
    ...baseUser,
    ...overrides,
  };
};

export const createMockUserWithProfile = (overrides?: any) => {
  const user = createMockUser(overrides?.user);
  
  return {
    ...user,
    profile: {
      id: 'profile-test-123',
      userId: user.id,
      avatar: null,
      bio: null,
      newsletter: true,
      notifications: true,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      ...overrides?.profile,
    },
  };
};

export const createMockVendor = (overrides?: any) => {
  return createMockUser({
    id: 'vendor-test-123',
    email: 'vendor@example.com',
    role: UserRole.VENDOR,
    ...overrides,
  });
};

export const createMockAdmin = (overrides?: any) => {
  return createMockUser({
    id: 'admin-test-123',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
    ...overrides,
  });
};
