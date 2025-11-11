# Contributing to Camera Backup

Thank you for your interest in contributing to Camera Backup! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Process](#development-process)
- [Pull Request Process](#pull-request-process)
- [Coding Standards](#coding-standards)
- [Testing Guidelines](#testing-guidelines)
- [Documentation](#documentation)

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inclusive experience for everyone. We pledge to:

- Use welcoming and inclusive language
- Respect differing viewpoints and experiences
- Accept constructive criticism gracefully
- Focus on what's best for the community
- Show empathy towards other community members

### Unacceptable Behavior

- Harassment, discrimination, or offensive comments
- Personal or political attacks
- Public or private harassment
- Publishing others' private information
- Other conduct inappropriate in a professional setting

## Getting Started

### Prerequisites

1. Node.js >= 18
2. Git
3. React Native development environment
4. AWS account (for testing S3 integration)

### Setting Up Development Environment

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/camera-backup.git
   cd camera-backup
   ```

3. Add upstream remote:
   ```bash
   git remote add upstream https://github.com/ORIGINAL_OWNER/camera-backup.git
   ```

4. Install dependencies:
   ```bash
   npm install
   cd ios && pod install && cd ..
   ```

5. Copy environment file:
   ```bash
   cp .env.example .env
   # Edit .env with your AWS credentials
   ```

6. Run the app:
   ```bash
   npm run ios    # or npm run android
   ```

## Development Process

### Branching Strategy

- `main` - Production-ready code
- `develop` - Development branch
- `feature/feature-name` - New features
- `bugfix/bug-description` - Bug fixes
- `hotfix/critical-fix` - Critical production fixes

### Creating a Branch

```bash
git checkout develop
git pull upstream develop
git checkout -b feature/your-feature-name
```

### Making Changes

1. Write clear, concise commit messages
2. Keep commits atomic (one logical change per commit)
3. Reference issues in commit messages when applicable

Example commit message:
```
feat: add biometric authentication for iOS

- Implement Face ID and Touch ID support
- Add permission handling
- Update settings screen with toggle

Closes #123
```

### Commit Message Format

Follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

## Pull Request Process

### Before Submitting

1. Ensure code follows style guidelines
2. Add/update tests as needed
3. Update documentation
4. Run linter: `npm run lint`
5. Run tests: `npm test`
6. Test on both iOS and Android
7. Update CHANGELOG.md

### Submitting a Pull Request

1. Push to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```

2. Open a pull request on GitHub
3. Fill out the PR template completely
4. Link related issues
5. Request review from maintainers

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Tested on iOS
- [ ] Tested on Android
- [ ] Added/updated unit tests
- [ ] Added/updated integration tests

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-reviewed code
- [ ] Commented complex code
- [ ] Updated documentation
- [ ] No new warnings
- [ ] Added tests
- [ ] All tests pass

## Screenshots (if applicable)
Add screenshots for UI changes

## Related Issues
Closes #123
```

### Review Process

1. Maintainers will review your PR
2. Address feedback promptly
3. Push additional commits if needed
4. Once approved, maintainers will merge

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Define proper types (avoid `any`)
- Use interfaces for complex objects
- Document complex types

Example:
```typescript
interface UploadResult {
  success: boolean;
  s3Key?: string;
  error?: string;
}

async function uploadFile(record: BackupRecord): Promise<UploadResult> {
  // Implementation
}
```

### React/React Native

- Use functional components
- Use hooks instead of class components
- Keep components focused and small
- Extract reusable logic into custom hooks

Example:
```typescript
const MyComponent: React.FC<Props> = ({prop1, prop2}) => {
  const [state, setState] = useState<Type>(initialValue);

  useEffect(() => {
    // Side effects
  }, [dependencies]);

  return <View>...</View>;
};
```

### Code Style

- Use ESLint and Prettier
- 2 spaces for indentation
- Single quotes for strings
- Semicolons required
- Trailing commas in multi-line

Run formatter:
```bash
npm run lint
npm run format
```

### File Organization

```
src/
├── components/      # Reusable UI components
├── screens/        # Screen components
├── services/       # Business logic
├── utils/          # Helper functions
├── types/          # TypeScript types
├── config/         # Configuration
└── context/        # React Context
```

### Naming Conventions

- **Files**: PascalCase for components, camelCase for utilities
- **Components**: PascalCase
- **Variables/Functions**: camelCase
- **Constants**: UPPER_SNAKE_CASE
- **Types/Interfaces**: PascalCase

## Testing Guidelines

### Unit Tests

- Test individual functions/components
- Mock external dependencies
- Aim for >80% coverage

Example:
```typescript
describe('formatBytes', () => {
  it('should format bytes correctly', () => {
    expect(formatBytes(1024)).toBe('1 KB');
  });
});
```

### Integration Tests

- Test service interactions
- Test complete user flows
- Use realistic test data

### Running Tests

```bash
npm test                 # Run all tests
npm test -- --watch     # Watch mode
npm test -- --coverage  # Coverage report
```

### Testing on Devices

- Test on real devices, not just simulators
- Test on multiple OS versions
- Test with poor network conditions
- Test with limited storage

## Documentation

### Code Documentation

- Document complex functions with JSDoc
- Explain "why" not "what"
- Keep comments up-to-date

Example:
```typescript
/**
 * Uploads a file to S3 with retry logic
 *
 * Automatically retries failed uploads up to maxRetries times
 * with exponential backoff.
 *
 * @param record - The backup record to upload
 * @param maxRetries - Maximum retry attempts
 * @returns Upload result with success status and S3 key
 */
async function uploadWithRetry(
  record: BackupRecord,
  maxRetries: number = 3
): Promise<UploadResult> {
  // Implementation
}
```

### README Updates

When adding features, update:
- README.md - User-facing documentation
- SETUP.md - Setup instructions
- API documentation (if applicable)

## Areas for Contribution

### High Priority

- Client-side encryption
- AWS Cognito integration
- Biometric authentication
- Improved error handling
- Performance optimizations

### Features

- Selective backup (choose albums)
- Photo restoration from S3
- Multiple backup destinations
- Backup scheduling
- Bandwidth throttling

### Improvements

- Better error messages
- UI/UX enhancements
- Accessibility improvements
- Internationalization (i18n)
- Dark mode

### Documentation

- Video tutorials
- FAQ section
- Troubleshooting guide
- API documentation
- Architecture diagrams

## Questions?

- Open an issue for questions
- Join discussions
- Check existing issues/PRs first

## Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Appreciated by the community!

## License

By contributing, you agree that your contributions will be licensed under the same license as the project (MIT License).

---

Thank you for contributing to Camera Backup! 🎉
