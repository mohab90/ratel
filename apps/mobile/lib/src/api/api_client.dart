import 'package:dio/dio.dart';

class ApiClient {
  ApiClient({String? baseUrl})
      : dio = Dio(
          BaseOptions(
            baseUrl: baseUrl ?? const String.fromEnvironment(
              'RETEL_API_URL',
              defaultValue: 'http://10.0.2.2:3000/api/v1',
            ),
            connectTimeout: const Duration(seconds: 15),
            receiveTimeout: const Duration(seconds: 20),
            headers: {'Content-Type': 'application/json'},
          ),
        ) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onError: (error, handler) async {
          final request = error.requestOptions;
          final canRefresh = error.response?.statusCode == 401 &&
              !request.path.startsWith('/auth/') &&
              request.extra['retried'] != true;
          if (!canRefresh || _refreshToken == null) {
            handler.next(error);
            return;
          }
          try {
            final token = await _refreshToken!();
            if (token == null) {
              handler.next(error);
              return;
            }
            setToken(token);
            request.extra['retried'] = true;
            request.headers['Authorization'] = 'Bearer $token';
            handler.resolve(await dio.fetch(request));
          } on DioException catch (_) {
            handler.next(error);
          }
        },
      ),
    );
  }

  final Dio dio;
  Future<String?> Function()? _refreshToken;

  void setTokenRefresher(Future<String?> Function() refresher) {
    _refreshToken = refresher;
  }

  void setToken(String? token) {
    if (token == null) {
      dio.options.headers.remove('Authorization');
    } else {
      dio.options.headers['Authorization'] = 'Bearer $token';
    }
  }
}

