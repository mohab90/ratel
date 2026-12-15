import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { GroupsModule } from './modules/groups/groups.module';
import { HealthModule } from './modules/health/health.module';
import { RecitationsModule } from './modules/recitations/recitations.module';
import { TeacherApplicationsModule } from './modules/teacher-applications/teacher-applications.module';
import { TeachersModule } from './modules/teachers/teachers.module';
import { PrismaModule } from './prisma/prisma.module';
import { QuranModule } from './modules/quran/quran.module';
import { MessagesModule } from './modules/messages/messages.module';
import { UsersModule } from './modules/users/users.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AdminModule } from './modules/admin/admin.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ImmediateModule } from './modules/immediate/immediate.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'] }),
    ThrottlerModule.forRoot([{ name: 'short', ttl: 60000, limit: 120 }]),
    PrismaModule,
    HealthModule,
    AuthModule,
    TeachersModule,
    TeacherApplicationsModule,
    RecitationsModule,
    BookingsModule,
    GroupsModule,
    QuranModule,
    MessagesModule,
    UsersModule,
    NotificationsModule,
    AdminModule,
    ReportsModule,
    ImmediateModule
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }]
})
export class AppModule {}

