const yaml = window.jsyaml

const defaultSpec = `openapi: 3.0.3
info:
  title: Sample CRUD API
  version: 1.0.0
servers:
  - url: http://localhost:3000
paths:
  /users:
    get:
      summary: List users
      responses:
        '200':
          description: ok
    post:
      summary: Create user
      responses:
        '201':
          description: created
  /users/{id}:
    get:
      summary: Get user
      responses:
        '200':
          description: ok
    put:
      summary: Update user
      responses:
        '200':
          description: updated
    delete:
      summary: Delete user
      responses:
        '204':
          description: deleted
components:
  schemas:
    User:
      type: object
      properties:
        id:
          type: integer
        name:
          type: string
        email:
          type: string
`

function tryParseOpenApi(specText) {
  if (!specText || !specText.trim()) {
    return yaml.load(defaultSpec)
  }

  try {
    return JSON.parse(specText)
  } catch {
    return yaml.load(specText)
  }
}

function toCamelCase(input) {
  return input
    .replace(/[-_ ]+(.)/g, (_, char) => char.toUpperCase())
    .replace(/^(.)/, (_, char) => char.toLowerCase())
}

function toPascalCase(input) {
  const camel = toCamelCase(input)
  return camel.charAt(0).toUpperCase() + camel.slice(1)
}

function pluralName(name) {
  if (name.endsWith('s')) {
    return `${name}es`
  }
  return `${name}s`
}

function sanitizeFieldName(name) {
  if (name === 'id') return 'externalId'
  return toCamelCase(name)
}

function extractResources(openApiDoc) {
  const schemas = openApiDoc?.components?.schemas ?? {}
  const schemaEntries = Object.entries(schemas)

  if (schemaEntries.length > 0) {
    return schemaEntries.map(([schemaName, schemaDef]) => {
      const modelName = toPascalCase(schemaName)
      const properties = schemaDef?.properties ?? { name: { type: 'string' } }
      const fields = Object.entries(properties)
        .filter(([fieldName]) => fieldName !== 'id')
        .map(([fieldName, fieldDef]) => ({
          name: sanitizeFieldName(fieldName),
          originalName: fieldName,
          type: fieldDef?.type ?? 'string',
        }))

      return {
        modelName,
        variableName: toCamelCase(modelName),
        routeName: pluralName(toCamelCase(modelName)),
        fields: fields.length > 0 ? fields : [{ name: 'name', originalName: 'name', type: 'string' }],
      }
    })
  }

  return [
    {
      modelName: 'Item',
      variableName: 'item',
      routeName: 'items',
      fields: [{ name: 'name', originalName: 'name', type: 'string' }],
    },
  ]
}

function prismaType(fieldType) {
  if (fieldType === 'integer' || fieldType === 'number') return 'Int'
  if (fieldType === 'boolean') return 'Boolean'
  return 'String'
}

function sqlType(fieldType, dbType) {
  if (fieldType === 'integer' || fieldType === 'number') return 'INT'
  if (fieldType === 'boolean') {
    if (dbType === 'postgresql') return 'BOOLEAN'
    if (dbType === 'mssql') return 'BIT'
    return 'TINYINT(1)'
  }
  if (dbType === 'mssql') return 'NVARCHAR(255)'
  return 'VARCHAR(255)'
}

function databaseConfig(dbType) {
  if (dbType === 'mysql') return { provider: 'mysql', url: 'mysql://root:password@localhost:3306/appdb' }
  if (dbType === 'sqlite') return { provider: 'sqlite', url: 'file:./dev.db' }
  if (dbType === 'mssql') {
    return {
      provider: 'sqlserver',
      url: 'sqlserver://localhost:1433;database=appdb;user=sa;password=YourStrong!Passw0rd;encrypt=true;trustServerCertificate=true',
    }
  }
  if (dbType === 'mongodb') return { provider: 'mongodb', url: 'mongodb://localhost:27017/appdb' }
  return { provider: 'postgresql', url: 'postgresql://postgres:password@localhost:5432/appdb' }
}

function buildPrismaModel(resource, dbType) {
  const fieldLines = resource.fields.map((field) => `  ${field.name} ${prismaType(field.type)}`).join('\n')

  if (dbType === 'mongodb') {
    return `model ${resource.modelName} {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
${fieldLines}
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}`
  }

  return `model ${resource.modelName} {
  id        Int      @id @default(autoincrement())
${fieldLines}
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}`
}

function buildPrismaSchema(resources, dbType) {
  const db = databaseConfig(dbType)
  const models = resources.map((resource) => buildPrismaModel(resource, dbType)).join('\n\n')

  return `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "${db.provider}"
  url      = env("DATABASE_URL")
}

${models}
`
}

function buildMigrationSql(resources, dbType) {
  if (dbType === 'mongodb') {
    return '# MongoDB with Prisma uses db push; SQL migration is not required.\n'
  }

  return resources
    .map((resource) => {
      const idDef = dbType === 'postgresql'
        ? 'id SERIAL PRIMARY KEY'
        : dbType === 'sqlite'
          ? 'id INTEGER PRIMARY KEY AUTOINCREMENT'
          : dbType === 'mssql'
            ? 'id INT IDENTITY(1,1) PRIMARY KEY'
            : 'id INT AUTO_INCREMENT PRIMARY KEY'

      const fieldDefs = resource.fields
        .map((field) => `  ${field.name} ${sqlType(field.type, dbType)} NOT NULL`)
        .join(',\n')

      const createdType = dbType === 'postgresql' ? 'TIMESTAMP' : dbType === 'mssql' ? 'DATETIME2' : 'DATETIME'

      return `CREATE TABLE ${resource.routeName} (\n  ${idDef},\n${fieldDefs},\n  created_at ${createdType} NOT NULL,\n  updated_at ${createdType} NOT NULL\n);`
    })
    .join('\n\n')
}

function buildExpressServer(resources, options, openApiJson) {
  const routeBlock = resources
    .map((resource) => {
      const createPayload = resource.fields.map((field) => field.name).join(', ')
      const updatePayload = resource.fields.map((field) => `${field.name}: req.body.${field.name}`).join(',\n      ')

      return `app.get('/${resource.routeName}', authenticate, async (_req, res) => {
  res.json(await prisma.${resource.routeName}.findMany())
})

app.get('/${resource.routeName}/:id', authenticate, async (req, res) => {
  const data = await prisma.${resource.routeName}.findUnique({ where: { id: Number(req.params.id) } })
  if (!data) return res.status(404).json({ message: '${resource.modelName} not found' })
  res.json(data)
})

app.post('/${resource.routeName}', authenticate, async (req, res) => {
  const created = await prisma.${resource.routeName}.create({ data: { ${createPayload} } })
  res.status(201).json(created)
})

app.put('/${resource.routeName}/:id', authenticate, async (req, res) => {
  const updated = await prisma.${resource.routeName}.update({
    where: { id: Number(req.params.id) },
    data: { ${updatePayload} }
  })
  res.json(updated)
})

app.delete('/${resource.routeName}/:id', authenticate, async (req, res) => {
  await prisma.${resource.routeName}.delete({ where: { id: Number(req.params.id) } })
  res.status(204).send()
})`
    })
    .join('\n\n')

  return `import express from 'express'
import cors from 'cors'
import jwt from 'jsonwebtoken'
import swaggerUi from 'swagger-ui-express'
import { PrismaClient } from '@prisma/client'

const app = express()
const prisma = new PrismaClient()
const SECRET = process.env.JWT_SECRET || '${options.tokenSecret || 'change-this-secret'}'

app.use(cors())
app.use(express.json())

const authenticate = (req, res, next) => {
  ${options.authEnabled ? `
  const auth = req.headers.authorization || ''
  const token = auth.replace('Bearer ', '')
  if (!token) return res.status(401).json({ message: 'Missing token' })
  try {
    jwt.verify(token, SECRET)
    next()
  } catch {
    return res.status(401).json({ message: 'Invalid token' })
  }
  ` : 'next()'}
}

app.post('/auth/token', (_req, res) => {
  const token = jwt.sign({ role: 'generator-user' }, SECRET, { expiresIn: '${options.tokenExpiry}' })
  res.json({ token })
})

app.use('/docs', swaggerUi.serve, swaggerUi.setup(${openApiJson}))

${routeBlock}

app.listen(3000, () => {
  console.log('Generated Express server running at http://localhost:3000')
  console.log('Swagger docs at http://localhost:3000/docs')
})
`
}

function buildFastifyServer(resources, options, openApiJson) {
  const routeBlock = resources
    .map((resource) => {
      const createPayload = resource.fields.map((field) => field.name).join(', ')
      const updatePayload = resource.fields.map((field) => `${field.name}: req.body.${field.name}`).join(',\n      ')

      return `fastify.get('/${resource.routeName}', { preHandler: authenticate }, async () => prisma.${resource.routeName}.findMany())

fastify.get('/${resource.routeName}/:id', { preHandler: authenticate }, async (req, reply) => {
  const data = await prisma.${resource.routeName}.findUnique({ where: { id: Number(req.params.id) } })
  if (!data) return reply.code(404).send({ message: '${resource.modelName} not found' })
  return data
})

fastify.post('/${resource.routeName}', { preHandler: authenticate }, async (req, reply) => {
  const created = await prisma.${resource.routeName}.create({ data: { ${createPayload} } })
  reply.code(201)
  return created
})

fastify.put('/${resource.routeName}/:id', { preHandler: authenticate }, async (req) => {
  return prisma.${resource.routeName}.update({ where: { id: Number(req.params.id) }, data: { ${updatePayload} } })
})

fastify.delete('/${resource.routeName}/:id', { preHandler: authenticate }, async (req, reply) => {
  await prisma.${resource.routeName}.delete({ where: { id: Number(req.params.id) } })
  reply.code(204)
})`
    })
    .join('\n\n')

  return `import Fastify from 'fastify'
import cors from '@fastify/cors'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

const fastify = Fastify({ logger: true })
const prisma = new PrismaClient()
const SECRET = process.env.JWT_SECRET || '${options.tokenSecret || 'change-this-secret'}'

await fastify.register(cors)
await fastify.register(swagger, { mode: 'static', specification: { document: ${openApiJson} } })
await fastify.register(swaggerUi, { routePrefix: '/docs' })

const authenticate = async (req, reply) => {
  ${options.authEnabled ? `
  const auth = req.headers.authorization || ''
  const token = auth.replace('Bearer ', '')
  if (!token) return reply.code(401).send({ message: 'Missing token' })
  try {
    jwt.verify(token, SECRET)
  } catch {
    return reply.code(401).send({ message: 'Invalid token' })
  }
  ` : 'return true'}
}

fastify.post('/auth/token', async () => {
  const token = jwt.sign({ role: 'generator-user' }, SECRET, { expiresIn: '${options.tokenExpiry}' })
  return { token }
})

${routeBlock}

fastify.listen({ port: 3000 }).then(() => {
  console.log('Generated Fastify server at http://localhost:3000')
  console.log('Swagger docs at http://localhost:3000/docs')
})
`
}

function buildKoaServer(resources, options, openApiJson) {
  const routeBlock = resources
    .map((resource) => {
      const createData = resource.fields.map((field) => `${field.name}: body.${field.name}`).join(',\n      ')
      const updateData = resource.fields.map((field) => `${field.name}: body.${field.name}`).join(',\n      ')

      return `router.get('/${resource.routeName}', authenticate, async (ctx) => {
  ctx.body = await prisma.${resource.routeName}.findMany()
})

router.get('/${resource.routeName}/:id', authenticate, async (ctx) => {
  const data = await prisma.${resource.routeName}.findUnique({ where: { id: Number(ctx.params.id) } })
  if (!data) {
    ctx.status = 404
    ctx.body = { message: '${resource.modelName} not found' }
    return
  }
  ctx.body = data
})

router.post('/${resource.routeName}', authenticate, async (ctx) => {
  const body = ctx.request.body || {}
  const created = await prisma.${resource.routeName}.create({ data: { ${createData} } })
  ctx.status = 201
  ctx.body = created
})

router.put('/${resource.routeName}/:id', authenticate, async (ctx) => {
  const body = ctx.request.body || {}
  const updated = await prisma.${resource.routeName}.update({
    where: { id: Number(ctx.params.id) },
    data: { ${updateData} }
  })
  ctx.body = updated
})

router.delete('/${resource.routeName}/:id', authenticate, async (ctx) => {
  await prisma.${resource.routeName}.delete({ where: { id: Number(ctx.params.id) } })
  ctx.status = 204
})`
    })
    .join('\n\n')

  return `import Koa from 'koa'
import Router from '@koa/router'
import cors from '@koa/cors'
import bodyParser from 'koa-bodyparser'
import jwt from 'jsonwebtoken'
import swaggerUi from 'swagger-ui-koa'
import { PrismaClient } from '@prisma/client'

const app = new Koa()
const router = new Router()
const prisma = new PrismaClient()
const SECRET = process.env.JWT_SECRET || '${options.tokenSecret || 'change-this-secret'}'

app.use(cors())
app.use(bodyParser())

const authenticate = async (ctx, next) => {
  ${options.authEnabled ? `
  const auth = ctx.headers.authorization || ''
  const token = auth.replace('Bearer ', '')
  if (!token) {
    ctx.status = 401
    ctx.body = { message: 'Missing token' }
    return
  }
  try {
    jwt.verify(token, SECRET)
    await next()
  } catch {
    ctx.status = 401
    ctx.body = { message: 'Invalid token' }
  }
  ` : 'await next()'}
}

router.post('/auth/token', (ctx) => {
  const token = jwt.sign({ role: 'generator-user' }, SECRET, { expiresIn: '${options.tokenExpiry}' })
  ctx.body = { token }
})

router.get('/docs', swaggerUi.setup(${openApiJson}))

${routeBlock}

app.use(swaggerUi.serve)
app.use(router.routes())
app.use(router.allowedMethods())

app.listen(3000, () => {
  console.log('Generated Koa server running at http://localhost:3000')
  console.log('Swagger docs at http://localhost:3000/docs')
})
`
}

function buildNestFiles(resources, options, openApiJson) {
  const first = resources[0]
  const createFields = first.fields.map((field) => `${field.name}: body?.${field.name}`).join(',\n        ')
  const updateFields = first.fields.map((field) => `${field.name}: body?.${field.name}`).join(',\n        ')

  return {
    'tsconfig.json': JSON.stringify({
      compilerOptions: {
        module: 'commonjs',
        emitDecoratorMetadata: true,
        experimentalDecorators: true,
        target: 'es2020',
        outDir: './dist',
        strict: false,
      },
      include: ['src/**/*'],
    }, null, 2),
    'src/app.module.ts': `import { Module } from '@nestjs/common'
import { ${first.modelName}Controller } from './${first.variableName}.controller'
import { ${first.modelName}Service } from './${first.variableName}.service'

@Module({
  controllers: [${first.modelName}Controller],
  providers: [${first.modelName}Service],
})
export class AppModule {}
`,
    'src/main.ts': `import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import jwt from 'jsonwebtoken'
import swaggerUi from 'swagger-ui-express'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const SECRET = process.env.JWT_SECRET || '${options.tokenSecret || 'change-this-secret'}'

  ${options.authEnabled ? `
  app.use((req, res, next) => {
    if (req.path === '/docs' || req.path === '/auth/token') return next()
    const auth = req.headers.authorization || ''
    const token = auth.replace('Bearer ', '')
    if (!token) return res.status(401).json({ message: 'Missing token' })
    try {
      jwt.verify(token, SECRET)
      next()
    } catch {
      return res.status(401).json({ message: 'Invalid token' })
    }
  })
  ` : ''}

  const server = app.getHttpAdapter().getInstance()
  server.use('/docs', swaggerUi.serve, swaggerUi.setup(${openApiJson}))
  server.post('/auth/token', (_req, res) => {
    const token = jwt.sign({ role: 'generator-user' }, SECRET, { expiresIn: '${options.tokenExpiry}' })
    res.json({ token })
  })

  await app.listen(3000)
}

bootstrap()
`,
    [`src/${first.variableName}.service.ts`]: `import { Injectable } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class ${first.modelName}Service {
  private prisma = new PrismaClient()

  findAll() {
    return this.prisma.${first.routeName}.findMany()
  }

  findOne(id: number) {
    return this.prisma.${first.routeName}.findUnique({ where: { id } })
  }

  create(body: any) {
    return this.prisma.${first.routeName}.create({ data: { ${createFields} } })
  }

  update(id: number, body: any) {
    return this.prisma.${first.routeName}.update({ where: { id }, data: { ${updateFields} } })
  }

  remove(id: number) {
    return this.prisma.${first.routeName}.delete({ where: { id } })
  }
}
`,
    [`src/${first.variableName}.controller.ts`]: `import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common'
import { ${first.modelName}Service } from './${first.variableName}.service'

@Controller('${first.routeName}')
export class ${first.modelName}Controller {
  constructor(private readonly service: ${first.modelName}Service) {}

  @Get()
  findAll() {
    return this.service.findAll()
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(Number(id))
  }

  @Post()
  create(@Body() body: any) {
    return this.service.create(body)
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.service.update(Number(id), body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(Number(id))
  }
}
`,
  }
}

function buildServerFile(resources, options, openApiDoc) {
  const openApiJson = JSON.stringify(openApiDoc, null, 2)
  if (options.framework === 'fastify') return buildFastifyServer(resources, options, openApiJson)
  if (options.framework === 'koa') return buildKoaServer(resources, options, openApiJson)
  return buildExpressServer(resources, options, openApiJson)
}

function buildGeneratedPackageJson(options) {
  const scripts = {
    start: 'node src/server.js',
    dev: 'node src/server.js',
    migrate: options.databaseType === 'mongodb' ? 'prisma db push' : 'prisma migrate dev --name init',
    'db:push': 'prisma db push',
  }

  const deps = {
    '@prisma/client': '^6.0.0',
    dotenv: '^16.4.5',
    jsonwebtoken: '^9.0.2',
    prisma: '^6.0.0',
    'swagger-ui-express': '^5.0.1',
  }

  const devDeps = {}

  if (options.framework === 'fastify') {
    deps.fastify = '^5.1.0'
    deps['@fastify/cors'] = '^10.0.1'
    deps['@fastify/swagger'] = '^9.0.0'
    deps['@fastify/swagger-ui'] = '^5.1.0'
  } else if (options.framework === 'koa') {
    deps.koa = '^2.15.3'
    deps['@koa/router'] = '^13.1.0'
    deps['koa-bodyparser'] = '^4.4.1'
    deps['@koa/cors'] = '^5.0.0'
    deps['swagger-ui-koa'] = '^1.0.0'
  } else if (options.framework === 'nestjs') {
    deps['@nestjs/common'] = '^11.0.0'
    deps['@nestjs/core'] = '^11.0.0'
    deps['@nestjs/platform-express'] = '^11.0.0'
    deps.rxjs = '^7.8.1'
    deps['reflect-metadata'] = '^0.2.2'
    scripts.start = 'node dist/main.js'
    scripts.dev = 'ts-node src/main.ts'
    devDeps.typescript = '^5.6.3'
    devDeps['ts-node'] = '^10.9.2'
    devDeps['@types/node'] = '^22.10.1'
  } else {
    deps.express = '^5.1.0'
    deps.cors = '^2.8.5'
  }

  if (options.generateTests) {
    scripts.test = options.testFramework === 'mocha' ? 'mocha' : 'jest'
    Object.assign(devDeps, options.testFramework === 'mocha' ? { mocha: '^11.7.4', chai: '^5.2.1' } : { jest: '^30.2.0' })
  }

  const packageJson = {
    name: 'generated-crud-server',
    version: '1.0.0',
    private: true,
    type: options.framework === 'nestjs' ? undefined : 'module',
    scripts,
    dependencies: deps,
  }

  if (Object.keys(devDeps).length) packageJson.devDependencies = devDeps
  return JSON.stringify(packageJson, null, 2)
}

function buildReadme(options) {
  return `# Generated CRUD Server

## Stack
- Framework: ${options.framework}
- API style: ${options.apiStyle}
- Database: ${options.databaseType}
- ORM: Prisma

## Quick start
1. \`sh scripts/install.sh\`
2. \`cp .env.example .env\`
3. \`npm run migrate\`
4. \`npm run dev\`

## Database support
MySQL / PostgreSQL / SQLite / MSSQL / MongoDB

## Swagger docs
- \`http://localhost:3000/docs\`
`
}

function buildInstallScript() {
  return `#!/usr/bin/env sh
set -e
npm install
npx prisma generate
echo "Install done. Next: npm run migrate && npm run dev"
`
}

function buildTestFile(options) {
  if (options.testFramework === 'mocha') {
    return `import { expect } from 'chai'

describe('generated server', () => {
  it('should be true', () => {
    expect(true).to.equal(true)
  })
})
`
  }
  return `describe('generated server', () => {
  it('should be true', () => {
    expect(true).toBe(true)
  })
})
`
}

function buildDockerFiles(options) {
  const db = databaseConfig(options.databaseType)
  return {
    dockerfile: `FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]
`,
    compose: `version: '3.8'
services:
  api:
    build: .
    ports:
      - '3000:3000'
    environment:
      - DATABASE_URL=${db.url}
    ${options.authEnabled && options.tokenSecret ? `      - JWT_SECRET=${options.tokenSecret}
    ` : ''}
`,
  }
}

function buildApiDocFiles(options) {
  if (options.docsTool === 'redoc') {
    return {
      'docs/redoc.html': `<!doctype html>
<html>
  <head>
    <title>API Docs</title>
    <script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script>
  </head>
  <body>
    <redoc spec-url="./openapi.yaml"></redoc>
  </body>
</html>
`,
    }
  }
  return { 'docs/swagger.md': '# Swagger UI is available at /docs\n' }
}

function buildCiFile(options) {
  if (options.ciProvider === 'gitlab-ci') {
    return {
      '.gitlab-ci.yml': `stages:\n  - test\n\ntest:\n  image: node:20\n  stage: test\n  script:\n    - npm install\n    - npm run test --if-present\n`,
    }
  }
  return {
    '.github/workflows/ci.yml': `name: CI\n\non:\n  push:\n  pull_request:\n\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 20\n      - run: npm install\n      - run: npm run test --if-present\n`,
  }
}

function generateProject(openApiSpec, options = {}) {
  const parsedOptions = {
    projectName: options.projectName || 'generated-crud-server',
    databaseType: options.databaseType || 'postgresql',
    framework: options.framework || 'express',
    apiStyle: options.apiStyle || 'rest',
    authEnabled: Boolean(options.authEnabled),
    tokenSecret: options.tokenSecret || '',
    tokenExpiry: options.tokenExpiry || '1h',
    generateTests: Boolean(options.generateTests),
    testFramework: options.testFramework || 'jest',
    generateDocker: Boolean(options.generateDocker),
    generateApiDocs: options.generateApiDocs !== false,
    docsTool: options.docsTool || 'swagger',
    generateCi: Boolean(options.generateCi),
    ciProvider: options.ciProvider || 'github-actions',
  }

  const openApiDoc = tryParseOpenApi(openApiSpec)
  const resources = extractResources(openApiDoc)
  const db = databaseConfig(parsedOptions.databaseType)

  const envSecretLine = parsedOptions.authEnabled && parsedOptions.tokenSecret
    ? `\nJWT_SECRET=${parsedOptions.tokenSecret}\n`
    : '\n# JWT_SECRET=<set-only-when-auth-enabled>\n'

  const files = {
    'package.json': buildGeneratedPackageJson(parsedOptions),
    '.env.example': `# Active database url (${parsedOptions.databaseType})\nDATABASE_URL=${db.url}\n\n# Optional templates\n# MYSQL_DATABASE_URL=mysql://root:password@localhost:3306/appdb\n# POSTGRES_DATABASE_URL=postgresql://postgres:password@localhost:5432/appdb\n# SQLITE_DATABASE_URL=file:./dev.db\n# MSSQL_DATABASE_URL=sqlserver://localhost:1433;database=appdb;user=sa;password=YourStrong!Passw0rd;encrypt=true;trustServerCertificate=true\n# MONGODB_DATABASE_URL=mongodb://localhost:27017/appdb\n${envSecretLine}`,
    'prisma/schema.prisma': buildPrismaSchema(resources, parsedOptions.databaseType),
    'prisma/migrations/001_init/migration.sql': buildMigrationSql(resources, parsedOptions.databaseType),
    'scripts/install.sh': buildInstallScript(),
    'openapi.yaml': yaml.dump(openApiDoc),
    'README.md': buildReadme(parsedOptions),
    'docs/database-setup.md': `# Database setup\n\nThis project supports MySQL, PostgreSQL, SQLite, MSSQL and MongoDB.\n\n- MySQL: mysql://root:password@localhost:3306/appdb\n- PostgreSQL: postgresql://postgres:password@localhost:5432/appdb\n- SQLite: file:./dev.db\n- MSSQL: sqlserver://localhost:1433;database=appdb;user=sa;password=YourStrong!Passw0rd;encrypt=true;trustServerCertificate=true\n- MongoDB: mongodb://localhost:27017/appdb\n`,
    'webmcp.json': JSON.stringify({
      name: 'generated-crud-server',
      version: '1.0.0',
      endpoints: [{ method: 'POST', path: '/api/generate', description: 'Generate project files from OpenAPI spec' }],
    }, null, 2),
    'webmcp-example.html': '<!doctype html><html><body><h1>WebMCP Example</h1></body></html>',
  }

  if (parsedOptions.framework === 'nestjs') {
    Object.assign(files, buildNestFiles(resources, parsedOptions, JSON.stringify(openApiDoc, null, 2)))
  } else {
    files['src/server.js'] = buildServerFile(resources, parsedOptions, openApiDoc)
  }

  if (parsedOptions.generateTests) files['tests/server.test.js'] = buildTestFile(parsedOptions)

  if (parsedOptions.generateDocker) {
    const dockerFiles = buildDockerFiles(parsedOptions)
    files.Dockerfile = dockerFiles.dockerfile
    files['docker-compose.yml'] = dockerFiles.compose
  }

  if (parsedOptions.generateApiDocs) Object.assign(files, buildApiDocFiles(parsedOptions))
  if (parsedOptions.generateCi) Object.assign(files, buildCiFile(parsedOptions))

  return {
    metadata: {
      projectName: parsedOptions.projectName,
      resources: resources.map((resource) => resource.modelName),
      generatedAt: new Date().toISOString(),
      framework: parsedOptions.framework,
      apiStyle: parsedOptions.apiStyle,
      databaseType: parsedOptions.databaseType,
    },
    files,
  }
}

window.generateProject = generateProject
