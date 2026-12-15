import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:dio/dio.dart';
import 'dart:io';

import '../api/api_client.dart';

class SessionStore extends ChangeNotifier {
  SessionStore({ApiClient? apiClient})
      : _api = apiClient ?? ApiClient() {
    _api.setTokenRefresher(_refreshAccessToken);
  }

  final ApiClient _api;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  String? accessToken;
  String? refreshToken;
  bool isRestoring = true;

  Future<void> restore() async {
    accessToken = await _storage.read(key: 'retel.access');
    refreshToken = await _storage.read(key: 'retel.refresh');
    _api.setToken(accessToken);
    isRestoring = false;
    notifyListeners();
  }

  Future<Map<String, dynamic>> requestOtp(String phone) async {
    final response = await _api.dio.post(
      '/auth/otp/request',
      data: {'phone': phone},
    );
    return Map<String, dynamic>.from(response.data['data'] as Map);
  }

  Future<void> verifyOtp({
    required String phone,
    required String code,
    String? name,
    String? section,
    bool? isAdult,
  }) async {
    final response = await _api.dio.post(
      '/auth/otp/verify',
      data: {
        'phone': phone,
        'code': code,
        if (name != null) 'name': name,
        if (section != null) 'section': section,
        if (isAdult != null) 'isAdult': isAdult,
      },
    );
    final data = Map<String, dynamic>.from(response.data['data'] as Map);
    accessToken = data['accessToken'] as String;
    refreshToken = data['refreshToken'] as String;
    await _storage.write(key: 'retel.access', value: accessToken);
    await _storage.write(key: 'retel.refresh', value: refreshToken);
    _api.setToken(accessToken);
    notifyListeners();
  }

  Future<List<Map<String, dynamic>>> teachers() async {
    final response = await _api.dio.get('/teachers');
    return (response.data['data'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<List<Map<String, dynamic>>> groups() async {
    final response = await _api.dio.get('/groups');
    return (response.data['data'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<List<Map<String, dynamic>>> quranAyahs(int surah) async {
    final response = await _api.dio.get('/quran/surahs/$surah/ayahs');
    final payload = response.data['data'];
    final rows = payload is List ? payload : payload['data'] as List;
    return rows
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<List<Map<String, dynamic>>> recitations() async {
    final response = await _api.dio.get('/recitations');
    return (response.data['data'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<List<Map<String, dynamic>>> bookings() async {
    final response = await _api.dio.get('/bookings');
    return (response.data['data'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<List<Map<String, dynamic>>> conversations() async {
    final response = await _api.dio.get('/messages/conversations');
    return (response.data['data'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<List<Map<String, dynamic>>> messages(String conversationId) async {
    final response = await _api.dio.get('/messages/conversations/$conversationId');
    return (response.data['data'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<void> sendMessage(String conversationId, String body) async {
    await _api.dio.post(
      '/messages/conversations/$conversationId',
      data: {'body': body},
    );
  }

  Future<void> joinGroup(String groupId) async {
    await _api.dio.post('/groups/$groupId/join');
  }

  Future<Map<String, dynamic>> requestImmediate({
    required String teacherId,
    required int surah,
    required int ayahFrom,
    required int ayahTo,
  }) async {
    final response = await _api.dio.post(
      '/immediate-requests',
      data: {
        'teacherId': teacherId,
        'surahNumber': surah,
        'ayahFrom': ayahFrom,
        'ayahTo': ayahTo,
      },
    );
    return Map<String, dynamic>.from(response.data['data'] as Map);
  }

  Future<Map<String, dynamic>> immediateStatus(String id) async {
    final response = await _api.dio.get('/immediate-requests/$id');
    return Map<String, dynamic>.from(response.data['data'] as Map);
  }

  Future<Map<String, dynamic>> liveSession(String bookingId) async {
    final response = await _api.dio.post('/bookings/$bookingId/live-session');
    return Map<String, dynamic>.from(response.data['data'] as Map);
  }

  Future<Map<String, dynamic>> profile() async {
    final response = await _api.dio.get('/me');
    return Map<String, dynamic>.from(response.data['data'] as Map);
  }

  Future<List<Map<String, dynamic>>> notifications() async {
    final response = await _api.dio.get('/notifications');
    return (response.data['data'] as List)
        .map((item) => Map<String, dynamic>.from(item as Map))
        .toList();
  }

  Future<void> markNotificationRead(String id) async {
    await _api.dio.patch('/notifications/$id/read');
  }

  Future<void> submitRecitation({
    required File audioFile,
    required String teacherId,
    required int surah,
    required int ayahFrom,
    required int ayahTo,
  }) async {
    final uploadResponse = await _api.dio.post(
      '/recitations/upload-url',
      data: {
        'contentType': 'audio/aac',
        'size': await audioFile.length(),
      },
    );
    final upload = Map<String, dynamic>.from(uploadResponse.data['data'] as Map);
    await Dio().put(
      upload['uploadUrl'] as String,
      data: audioFile.openRead(),
      options: Options(
        headers: {
          'Content-Type': 'audio/aac',
          'Content-Length': await audioFile.length(),
        },
      ),
    );
    await _api.dio.post(
      '/recitations',
      data: {
        'teacherId': teacherId,
        'surahFrom': surah,
        'surahTo': surah,
        'ayahFrom': ayahFrom,
        'ayahTo': ayahTo,
        'storageKey': upload['storageKey'],
        'mimeType': 'audio/aac',
      },
    );
  }

  Future<void> logout() async {
    if (accessToken != null) {
      try {
        await _api.dio.post('/auth/logout');
      } catch (_) {
        // Local logout must still clear credentials if the server is unavailable.
      }
    }
    accessToken = null;
    refreshToken = null;
    _api.setToken(null);
    await _storage.deleteAll();
    notifyListeners();
  }

  Future<String?> _refreshAccessToken() async {
    final currentRefreshToken = refreshToken;
    if (currentRefreshToken == null) return null;
    try {
      final response = await Dio(
        BaseOptions(baseUrl: _api.dio.options.baseUrl),
      ).post(
        '/auth/refresh',
        data: {'refreshToken': currentRefreshToken},
      );
      accessToken = response.data['data']['accessToken'] as String;
      await _storage.write(key: 'retel.access', value: accessToken);
      _api.setToken(accessToken);
      return accessToken;
    } on DioException {
      accessToken = null;
      refreshToken = null;
      _api.setToken(null);
      await _storage.deleteAll();
      notifyListeners();
      return null;
    }
  }
}

