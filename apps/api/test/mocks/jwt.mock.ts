export const createMockJwtService = () => {
  return {
    sign: jest.fn((payload: any, options?: any) => {
      return `mock.jwt.token.${payload.sub || 'user-id'}`;
    }),
    signAsync: jest.fn((payload: any, options?: any) => {
      return Promise.resolve(`mock.jwt.token.${payload.sub || 'user-id'}`);
    }),
    verify: jest.fn((token: string, options?: any) => {
      const parts = token.split('.');
      const userId = parts[parts.length - 1] || 'user-id';
      return {
        sub: userId,
        email: 'test@example.com',
        role: 'CUSTOMER',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
    }),
    verifyAsync: jest.fn((token: string, options?: any) => {
      const parts = token.split('.');
      const userId = parts[parts.length - 1] || 'user-id';
      return Promise.resolve({
        sub: userId,
        email: 'test@example.com',
        role: 'CUSTOMER',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
    }),
    decode: jest.fn((token: string, options?: any) => {
      const parts = token.split('.');
      const userId = parts[parts.length - 1] || 'user-id';
      return {
        sub: userId,
        email: 'test@example.com',
        role: 'CUSTOMER',
      };
    }),
  };
};
